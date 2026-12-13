(() => {
  "use strict";

  // Lightweight pure-Python NumPy compatibility module tailored for Syllabus 08074 & Ch9.
  const NUMPY_SHIM_PY = String.raw`
import builtins as _builtins
import math as _math
import random as _py_random
import sys as _sys

__path__ = []

def _infer_shape(obj):
    if isinstance(obj, ndarray):
        return obj.shape
    if isinstance(obj, (list, tuple)):
        if len(obj) == 0:
            return (0,)
        first = _infer_shape(obj[0])
        for item in obj[1:]:
            if _infer_shape(item) != first:
                raise ValueError("inhomogeneous array shape")
        return (len(obj),) + first
    return ()

def _flatten(obj):
    if isinstance(obj, ndarray):
        return list(obj._data)
    if isinstance(obj, (list, tuple)):
        out = []
        for item in obj:
            out.extend(_flatten(item))
        return out
    return [obj]

def _prod(shape):
    res = 1
    for d in shape:
        res *= d
    return res

def _strides(shape):
    st = []
    acc = 1
    for d in reversed(shape):
        st.append(acc)
        acc *= d
    st.reverse()
    return tuple(st)

def _detect_dtype(data, dtype=None):
    if dtype is not None:
        return str(dtype)
    if any(isinstance(v, float) for v in data):
        return "float64"
    if data and all(isinstance(v, bool) for v in data):
        return "bool"
    return "int64"

def _cast_value(v, dtype_str):
    if dtype_str == "bool":
        return bool(v)
    if dtype_str.startswith("float"):
        return float(v)
    if dtype_str.startswith("int"):
        return int(v)
    return v

def _format_scalar(v):
    if isinstance(v, bool):
        return "True" if v else "False"
    if isinstance(v, float):
        if v.is_integer():
            return f"{int(v)}."
        return repr(v)
    return str(v)

def _broadcast_shapes(s1, s2):
    n = _builtins.max(len(s1), len(s2))
    p1 = (1,) * (n - len(s1)) + s1
    p2 = (1,) * (n - len(s2)) + s2
    out = []
    for a, b in zip(p1, p2):
        if a == b:
            out.append(a)
        elif a == 1:
            out.append(b)
        elif b == 1:
            out.append(a)
        else:
            raise ValueError(f"operands could not be broadcast together with shapes {s1} {s2}")
    return tuple(out)

def _unravel_index(flat_idx, shape):
    coords = []
    rem = flat_idx
    for st in _strides(shape):
        coords.append(rem // st)
        rem %= st
    return coords

def _ravel_broadcast(coords, orig_shape, target_shape):
    pad = len(target_shape) - len(orig_shape)
    st = _strides(orig_shape)
    idx = 0
    for axis, dim in enumerate(orig_shape):
        if dim > 1:
            idx += coords[axis + pad] * st[axis]
    return idx

class ndarray:
    def __init__(self, data, shape, dtype=None):
        self.shape = tuple(shape)
        self.ndim = len(self.shape)
        self.size = _prod(self.shape)
        self.dtype = _detect_dtype(data, dtype)
        self._data = [_cast_value(v, self.dtype) for v in data]

    @property
    def T(self):
        if self.ndim <= 1:
            return self.copy()
        if self.ndim == 2:
            r, c = self.shape
            out = [self._data[i * c + j] for j in range(c) for i in range(r)]
            return ndarray(out, (c, r), self.dtype)
        axes_shape = tuple(reversed(self.shape))
        out = []
        for idx in range(self.size):
            coords = _unravel_index(idx, axes_shape)
            orig_coords = list(reversed(coords))
            st = _strides(self.shape)
            flat = _builtins.sum(a * b for a, b in zip(orig_coords, st))
            out.append(self._data[flat])
        return ndarray(out, axes_shape, self.dtype)

    def copy(self):
        return ndarray(list(self._data), self.shape, self.dtype)

    def reshape(self, *shape):
        if len(shape) == 1 and isinstance(shape[0], (tuple, list)):
            shape = tuple(shape[0])
        shape = list(shape)
        neg_idx = [i for i, d in enumerate(shape) if d == -1]
        if len(neg_idx) > 1:
            raise ValueError("can only specify one unknown dimension")
        if neg_idx:
            known = 1
            for d in shape:
                if d != -1:
                    known *= d
            if known == 0 or self.size % known != 0:
                raise ValueError(f"cannot reshape array of size {self.size}")
            shape[neg_idx[0]] = self.size // known
        target = tuple(int(d) for d in shape)
        if _prod(target) != self.size:
            raise ValueError(f"cannot reshape array of size {self.size} into shape {target}")
        return ndarray(list(self._data), target, self.dtype)

    def resize(self, *shape):
        if len(shape) == 1 and isinstance(shape[0], (tuple, list)):
            shape = tuple(shape[0])
        target = tuple(int(d) for d in shape)
        new_size = _prod(target)
        if new_size <= len(self._data):
            self._data = self._data[:new_size]
        else:
            pad_val = 0.0 if self.dtype.startswith("float") else (False if self.dtype == "bool" else 0)
            self._data = self._data + [pad_val] * (new_size - len(self._data))
        self.shape = target
        self.ndim = len(target)
        self.size = new_size

    def tolist(self):
        def _build(offset, shape):
            if len(shape) == 0:
                return self._data[offset]
            if len(shape) == 1:
                return list(self._data[offset:offset + shape[0]])
            step = _prod(shape[1:])
            return [_build(offset + i * step, shape[1:]) for i in range(shape[0])]
        return _build(0, self.shape)

    def __len__(self):
        return self.shape[0] if self.ndim > 0 else 0

    def __iter__(self):
        if self.ndim == 0:
            raise TypeError("iteration over a 0-d array")
        for i in range(self.shape[0]):
            yield self[i]

    def _binary_op(self, other, fn, force_dtype=None):
        if not isinstance(other, ndarray):
            other_arr = array(other) if isinstance(other, (list, tuple)) else ndarray([other], ())
        else:
            other_arr = other
        target_shape = _broadcast_shapes(self.shape, other_arr.shape)
        total = _prod(target_shape)
        out = []
        for idx in range(total):
            coords = _unravel_index(idx, target_shape) if target_shape else []
            v1 = self._data[_ravel_broadcast(coords, self.shape, target_shape)]
            v2 = other_arr._data[_ravel_broadcast(coords, other_arr.shape, target_shape)]
            out.append(fn(v1, v2))
        return ndarray(out, target_shape, force_dtype)

    def __add__(self, other): return self._binary_op(other, lambda a, b: a + b)
    def __radd__(self, other): return self._binary_op(other, lambda a, b: b + a)
    def __sub__(self, other): return self._binary_op(other, lambda a, b: a - b)
    def __rsub__(self, other): return self._binary_op(other, lambda a, b: b - a)
    def __mul__(self, other): return self._binary_op(other, lambda a, b: a * b)
    def __rmul__(self, other): return self._binary_op(other, lambda a, b: b * a)
    def __truediv__(self, other): return self._binary_op(other, lambda a, b: a / b, "float64")
    def __rtruediv__(self, other): return self._binary_op(other, lambda a, b: b / a, "float64")
    def __floordiv__(self, other): return self._binary_op(other, lambda a, b: a // b)
    def __rfloordiv__(self, other): return self._binary_op(other, lambda a, b: b // a)
    def __mod__(self, other): return self._binary_op(other, lambda a, b: a % b)
    def __rmod__(self, other): return self._binary_op(other, lambda a, b: b % a)
    def __pow__(self, other): return self._binary_op(other, lambda a, b: a ** b)
    def __rpow__(self, other): return self._binary_op(other, lambda a, b: b ** a)

    def __lt__(self, other): return self._binary_op(other, lambda a, b: a < b, "bool")
    def __le__(self, other): return self._binary_op(other, lambda a, b: a <= b, "bool")
    def __gt__(self, other): return self._binary_op(other, lambda a, b: a > b, "bool")
    def __ge__(self, other): return self._binary_op(other, lambda a, b: a >= b, "bool")
    def __eq__(self, other): return self._binary_op(other, lambda a, b: a == b, "bool")
    def __ne__(self, other): return self._binary_op(other, lambda a, b: a != b, "bool")
    def __neg__(self): return ndarray([-v for v in self._data], self.shape, self.dtype)
    def __pos__(self): return self.copy()

    def __getitem__(self, key):
        if isinstance(key, ndarray) and key.dtype == "bool":
            if key.shape != self.shape:
                raise IndexError("boolean index did not match indexed array shape")
            picked = [v for v, flag in zip(self._data, key._data) if flag]
            return ndarray(picked, (len(picked),), self.dtype)

        if isinstance(key, tuple) and all(isinstance(k, ndarray) for k in key):
            if len(key) != self.ndim:
                raise IndexError("coordinate tuple length mismatch")
            st = _strides(self.shape)
            picked = []
            for pos in range(key[0].size):
                flat = _builtins.sum(int(key[ax]._data[pos]) * st[ax] for ax in range(self.ndim))
                picked.append(self._data[flat])
            return ndarray(picked, (len(picked),), self.dtype)

        if not isinstance(key, tuple):
            key = (key,)
        if len(key) > self.ndim:
            raise IndexError("too many indices for array")
        specs = list(key) + [slice(None)] * (self.ndim - len(key))

        axis_lists = []
        out_shape = []
        for ax, sp in enumerate(specs):
            dim = self.shape[ax]
            if isinstance(sp, int):
                idx = sp + dim if sp < 0 else sp
                if idx < 0 or idx >= dim:
                    raise IndexError(f"index {sp} is out of bounds for axis {ax} with size {dim}")
                axis_lists.append([idx])
            elif isinstance(sp, slice):
                inds = list(range(*sp.indices(dim)))
                axis_lists.append(inds)
                out_shape.append(len(inds))
            else:
                raise IndexError(f"unsupported index type: {type(sp)}")

        if len(out_shape) == 0:
            st = _strides(self.shape)
            flat = _builtins.sum(axis_lists[ax][0] * st[ax] for ax in range(self.ndim))
            return self._data[flat]

        st = _strides(self.shape)
        out_data = []
        def _collect(ax, flat_acc):
            if ax == self.ndim:
                out_data.append(self._data[flat_acc])
                return
            for i in axis_lists[ax]:
                _collect(ax + 1, flat_acc + i * st[ax])
        _collect(0, 0)
        return ndarray(out_data, tuple(out_shape), self.dtype)

    def _reduce(self, axis, op):
        if self.size == 0:
            raise ValueError("zero-size array reduction")
        if axis is None:
            return op(self._data)
        if axis < 0:
            axis += self.ndim
        if axis < 0 or axis >= self.ndim:
            raise ValueError(f"axis {axis} out of bounds for array of dimension {self.ndim}")
        out_shape = self.shape[:axis] + self.shape[axis + 1:]
        st = _strides(self.shape)
        out_data = []
        total_out = _prod(out_shape)
        for oidx in range(total_out):
            ocoords = _unravel_index(oidx, out_shape) if out_shape else []
            vals = []
            for k in range(self.shape[axis]):
                full = list(ocoords[:axis]) + [k] + list(ocoords[axis:])
                flat = _builtins.sum(a * b for a, b in zip(full, st))
                vals.append(self._data[flat])
            out_data.append(op(vals))
        if len(out_shape) == 0:
            return out_data[0]
        return ndarray(out_data, out_shape)

    def sum(self, axis=None):
        return self._reduce(axis, lambda vals: _builtins.sum(vals))

    def mean(self, axis=None):
        return self._reduce(axis, lambda vals: _builtins.sum(vals) / len(vals))

    def max(self, axis=None):
        return self._reduce(axis, lambda vals: _builtins.max(vals))

    def min(self, axis=None):
        return self._reduce(axis, lambda vals: _builtins.min(vals))

    def dot(self, other):
        if not isinstance(other, ndarray):
            other = array(other)
        if self.ndim == 1 and other.ndim == 1:
            if self.shape[0] != other.shape[0]:
                raise ValueError("shapes not aligned")
            return _builtins.sum(a * b for a, b in zip(self._data, other._data))
        if self.ndim == 2 and other.ndim == 2:
            r1, c1 = self.shape
            r2, c2 = other.shape
            if c1 != r2:
                raise ValueError("shapes not aligned")
            out = []
            for i in range(r1):
                for j in range(c2):
                    out.append(_builtins.sum(self._data[i * c1 + k] * other._data[k * c2 + j] for k in range(c1)))
            return ndarray(out, (r1, c2))
        raise ValueError("dot supports 1D or 2D arrays")

    def __str__(self):
        if self.ndim == 0:
            return _format_scalar(self._data[0])
        if self.ndim == 1:
            return "[" + " ".join(_format_scalar(v) for v in self._data) + "]"
        if self.ndim == 2:
            r, c = self.shape
            strs = [_format_scalar(v) for v in self._data]
            width = _builtins.max((len(s) for s in strs), default=1)
            rows = []
            for i in range(r):
                row_txt = " ".join(strs[i * c + j].rjust(width) for j in range(c))
                rows.append(("[" if i == 0 else " [") + row_txt + "]")
            return "[" + "\n".join(rows) + "]"
        return repr(self.tolist())

    def __repr__(self):
        return f"array({self.tolist()!r})"

def array(obj, dtype=None):
    if isinstance(obj, ndarray):
        return ndarray(list(obj._data), obj.shape, dtype or obj.dtype)
    shape = _infer_shape(obj)
    flat = _flatten(obj)
    return ndarray(flat, shape, dtype)

def arange(start, stop=None, step=1, dtype=None):
    if stop is None:
        stop = start
        start = 0
    vals = []
    cur = start
    if step > 0:
        while cur < stop:
            vals.append(cur)
            cur += step
    elif step < 0:
        while cur > stop:
            vals.append(cur)
            cur += step
    else:
        raise ValueError("step must not be zero")
    return ndarray(vals, (len(vals),), dtype)

def zeros(shape, dtype="float64"):
    if isinstance(shape, int):
        shape = (shape,)
    shape = tuple(int(d) for d in shape)
    return ndarray([0] * _prod(shape), shape, dtype)

def ones(shape, dtype="float64"):
    if isinstance(shape, int):
        shape = (shape,)
    shape = tuple(int(d) for d in shape)
    return ndarray([1] * _prod(shape), shape, dtype)

def eye(n, dtype="float64"):
    n = int(n)
    data = [1 if i == j else 0 for i in range(n) for j in range(n)]
    return ndarray(data, (n, n), dtype)

def linspace(start, stop, num=50, dtype="float64"):
    num = int(num)
    if num <= 0:
        return ndarray([], (0,), dtype)
    if num == 1:
        return ndarray([float(start)], (1,), dtype)
    step = (stop - start) / (num - 1)
    vals = [start + i * step for i in range(num - 1)] + [float(stop)]
    return ndarray(vals, (num,), dtype)

def where(cond):
    if not isinstance(cond, ndarray):
        cond = array(cond, dtype="bool")
    coords = [[] for _ in range(_builtins.max(1, cond.ndim))]
    for idx, flag in enumerate(cond._data):
        if flag:
            c = _unravel_index(idx, cond.shape) if cond.ndim > 0 else [0]
            for ax, val in enumerate(c):
                coords[ax].append(val)
    return tuple(ndarray(axis_vals, (len(axis_vals),), "int64") for axis_vals in coords)

def sum(a, axis=None): return array(a).sum(axis=axis)
def mean(a, axis=None): return array(a).mean(axis=axis)
def max(a, axis=None): return array(a).max(axis=axis)
def min(a, axis=None): return array(a).min(axis=axis)
def dot(a, b): return array(a).dot(array(b))

class _RandomMod:
    def seed(self, s=None):
        _py_random.seed(s)
    def randint(self, low, high=None, size=None):
        if high is None:
            high = low
            low = 0
        if size is None:
            return _py_random.randrange(low, high)
        shape = (size,) if isinstance(size, int) else tuple(size)
        return ndarray([_py_random.randrange(low, high) for _ in range(_prod(shape))], shape, "int64")
    def rand(self, *args):
        if not args:
            return _py_random.random()
        shape = tuple(int(a) for a in args)
        return ndarray([_py_random.random() for _ in range(_prod(shape))], shape, "float64")
    def randn(self, *args):
        if not args:
            return _py_random.gauss(0.0, 1.0)
        shape = tuple(int(a) for a in args)
        return ndarray([_py_random.gauss(0.0, 1.0) for _ in range(_prod(shape))], shape, "float64")

random = _RandomMod()
_sys.modules["numpy.random"] = random
`;

  // Isolated Python runner harness executed once on Brython init.
  const RUNNER_BOOTSTRAP_PY = String.raw`
import ast
import builtins
import io
import json
import sys
import time
import traceback
from browser import window

_ORIG_INPUT = builtins.input
_ORIG_OPEN = builtins.open

class _VirtualStdin:
    def __init__(self, text=""):
        self._text = (text or "").replace("\r\n", "\n").replace("\r", "\n")
        self._pos = 0

    def read(self, n=-1):
        if n is None or n < 0:
            res = self._text[self._pos:]
            self._pos = len(self._text)
            return res
        res = self._text[self._pos:self._pos + n]
        self._pos += n
        return res

    def readline(self):
        if self._pos >= len(self._text):
            return ""
        nl = self._text.find("\n", self._pos)
        if nl == -1:
            res = self._text[self._pos:]
            self._pos = len(self._text)
            return res
        res = self._text[self._pos:nl + 1]
        self._pos = nl + 1
        return res

    def readlines(self):
        out = []
        while True:
            line = self.readline()
            if not line:
                break
            out.append(line)
        return out

    def __iter__(self):
        return self

    def __next__(self):
        line = self.readline()
        if line == "":
            raise StopIteration
        return line

def _norm_vpath(raw_path):
    p = str(raw_path).replace("\\", "/").strip()
    while p.startswith("./"):
        p = p[2:]
    p = p.lstrip("/")
    if not p or ".." in p.split("/"):
        raise ValueError(f"Illegal virtual file path: {raw_path}")
    return p

class _VirtualFile:
    def __init__(self, path, mode, vfs):
        self._path = path
        self._mode = mode
        self._vfs = vfs
        self._writable = any(ch in mode for ch in ("w", "a", "x", "+"))
        self._binary = "b" in mode
        self.closed = False

        if "r" in mode and path not in vfs:
            raise FileNotFoundError(2, f"No such file or directory: '{path}'")
        if "x" in mode and path in vfs:
            raise FileExistsError(17, f"File exists: '{path}'")

        if "w" in mode or "x" in mode:
            initial = ""
        elif "a" in mode or "r" in mode:
            initial = vfs.get(path, "")
        else:
            initial = vfs.get(path, "")

        if self._binary:
            raw_bytes = initial.encode("utf-8") if isinstance(initial, str) else bytes(initial)
            self._buf = io.BytesIO(raw_bytes)
            if "a" in mode:
                self._buf.seek(0, 2)
        else:
            self._buf = io.StringIO(str(initial))
            if "a" in mode:
                self._buf.seek(0, 2)

    def _sync(self):
        if self._writable and not self.closed:
            val = self._buf.getvalue()
            if self._binary:
                self._vfs[self._path] = val.decode("utf-8", errors="replace")
            else:
                self._vfs[self._path] = val

    def read(self, n=-1):
        return self._buf.read(n)

    def readline(self, limit=-1):
        return self._buf.readline(limit)

    def readlines(self, hint=-1):
        return self._buf.readlines(hint)

    def write(self, data):
        res = self._buf.write(data)
        self._sync()
        return res

    def writelines(self, lines):
        self._buf.writelines(lines)
        self._sync()

    def seek(self, offset, whence=0):
        return self._buf.seek(offset, whence)

    def tell(self):
        return self._buf.tell()

    def flush(self):
        self._sync()

    def close(self):
        if not self.closed:
            self._sync()
            self.closed = True
            self._buf.close()

    def __iter__(self):
        return self._buf.__iter__()

    def __next__(self):
        return self._buf.__next__()

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        self.close()
        return False

def _inject_loop_ticks(code):
    tree = ast.parse(code, filename="main.py", mode="exec")
    sites = set()
    for node in ast.walk(tree):
        if isinstance(node, (ast.While, ast.For, ast.AsyncFor)) and node.body:
            first = node.body[0]
            sites.add((first.lineno, first.col_offset))
    if not sites:
        return code
    lines = code.splitlines()
    for lineno, col in sorted(sites, reverse=True):
        idx = lineno - 1
        if 0 <= idx < len(lines):
            line = lines[idx]
            char_col = len(line.encode("utf-8")[:col].decode("utf-8", errors="ignore"))
            prefix = line[:char_col]
            if prefix.strip() == "":
                lines.insert(idx, prefix + "__eal_tick__()")
            else:
                lines[idx] = line[:char_col] + "__eal_tick__(); " + line[char_col:]
    return "\n".join(lines) + ("\n" if code.endswith("\n") else "")

def _eal_run_json(payload_json):
    try:
        payload = json.loads(payload_json)
        code = str(payload.get("code") or "")
        stdin_text = str(payload.get("stdin") or "")
        raw_files = payload.get("files") if isinstance(payload.get("files"), dict) else {}
        timeout_sec = float(payload.get("timeoutSec") or 5.0)
    except Exception as exc:
        return json.dumps({
            "ok": False,
            "stdout": "",
            "stderr": f"Invalid execution payload: {exc}",
            "timedOut": False,
            "durationMs": 0
        }, ensure_ascii=False)

    vfs = {}
    try:
        for k, v in raw_files.items():
            vfs[_norm_vpath(k)] = str(v)
    except Exception as exc:
        return json.dumps({
            "ok": False,
            "stdout": "",
            "stderr": str(exc),
            "timedOut": False,
            "durationMs": 0
        }, ensure_ascii=False)

    stdout_buf = io.StringIO()
    stderr_buf = io.StringIO()
    stdin_obj = _VirtualStdin(stdin_text)

    def _vinput(prompt=""):
        if prompt:
            stdout_buf.write(str(prompt))
        line = stdin_obj.readline()
        if line == "":
            raise EOFError("EOF when reading a line")
        return line.rstrip("\r\n")

    def _vopen(file, mode="r", buffering=-1, encoding=None, errors=None, newline=None, closefd=True, opener=None):
        norm = _norm_vpath(file)
        return _VirtualFile(norm, mode, vfs)

    start_ts = time.monotonic()
    timed_out = False

    def _tick():
        nonlocal timed_out
        if time.monotonic() - start_ts > timeout_sec:
            timed_out = True
            raise TimeoutError(f"[Timeout] 程序运行超过 {timeout_sec:.0f} 秒已被终止（请检查是否存在死循环）。")

    orig_stdout, orig_stderr, orig_stdin = sys.stdout, sys.stderr, sys.stdin
    sys.stdout = stdout_buf
    sys.stderr = stderr_buf
    sys.stdin = stdin_obj
    builtins.input = _vinput
    builtins.open = _vopen

    ok = False
    try:
        instrumented_src = _inject_loop_ticks(code)
        compiled = compile(instrumented_src, "main.py", "exec")
        exec_env = {
            "__name__": "__main__",
            "__eal_tick__": _tick,
            "input": _vinput,
            "open": _vopen
        }
        exec(compiled, exec_env)
        ok = True
    except BaseException:
        if timed_out:
            stderr_buf.write(f"[Timeout] 程序运行超过 {timeout_sec:.0f} 秒已被终止（请检查是否存在死循环或阻塞）。\n")
        else:
            traceback.print_exc(file=stderr_buf)
    finally:
        sys.stdout = orig_stdout
        sys.stderr = orig_stderr
        sys.stdin = orig_stdin
        builtins.input = _ORIG_INPUT
        builtins.open = _ORIG_OPEN

    elapsed_ms = round((time.monotonic() - start_ts) * 1000, 1)
    return json.dumps({
        "ok": ok,
        "stdout": stdout_buf.getvalue(),
        "stderr": stderr_buf.getvalue(),
        "timedOut": timed_out,
        "durationMs": elapsed_ms,
        "files": vfs
    }, ensure_ascii=False)

window.__ealPyExecJson = _eal_run_json
`;

  let initialized = false;
  let initError = null;

  function ensureInit() {
    if (initialized) return true;
    if (initError) return false;
    try {
      if (typeof window.__BRYTHON__ === "undefined") {
        throw new Error("未检测到 Brython 运行时（请确认 vendor/brython/brython.min.js 已加载）");
      }
      if (typeof window.brython === "function") {
        window.brython({ debug: 1, pythonpath: [] });
      }
      window.__BRYTHON__.update_VFS({
        numpy: [".py", NUMPY_SHIM_PY, [], 0]
      });
      window.__BRYTHON__.runPythonSource(RUNNER_BOOTSTRAP_PY, { id: "__eal_py_runner__" });
      if (typeof window.__ealPyExecJson !== "function") {
        throw new Error("Python 沙盒引导函数未就绪");
      }
      initialized = true;
      return true;
    } catch (err) {
      initError = err && err.message ? err.message : String(err);
      return false;
    }
  }

  function normalizeOutput(text) {
    const normalized = String(text || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    return normalized
      .split("\n")
      .map((line) => line.replace(/\s+$/, ""))
      .join("\n")
      .trim();
  }

  function matchOutput(actual, expected, mode) {
    const normActual = normalizeOutput(actual);
    const normExpected = normalizeOutput(expected);
    if (mode === "contains") {
      return normActual.includes(normExpected);
    }
    if (mode === "lines") {
      const aLines = normActual.split("\n").map((l) => l.trim()).filter(Boolean);
      const eLines = normExpected.split("\n").map((l) => l.trim()).filter(Boolean);
      return aLines.length === eLines.length && aLines.every((v, idx) => v === eLines[idx]);
    }
    return normActual === normExpected;
  }

  function getStatus() {
    const ok = ensureInit();
    const verTuple = ok && window.__BRYTHON__?.version_info
      ? window.__BRYTHON__.version_info.slice(0, 3).join(".")
      : "3.13";
    return {
      ok,
      pythonVersion: verTuple,
      engine: "Brython (纯前端静态沙盒)",
      error: initError,
      packages: {
        numpy: ok,
        pandas: false,
        matplotlib: false
      }
    };
  }

  function runCode(code, stdinText = "", virtualFiles = {}, timeoutSec = 5.0) {
    if (!ensureInit()) {
      return {
        ok: false,
        stdout: "",
        stderr: `浏览器内置 Python 引擎初始化失败：${initError || "未知错误"}`,
        timedOut: false,
        durationMs: 0
      };
    }
    try {
      const payload = JSON.stringify({
        code: String(code ?? ""),
        stdin: String(stdinText ?? ""),
        files: virtualFiles && typeof virtualFiles === "object" ? virtualFiles : {},
        timeoutSec
      });
      const rawResult = window.__ealPyExecJson(payload);
      return JSON.parse(rawResult);
    } catch (err) {
      return {
        ok: false,
        stdout: "",
        stderr: `运行异常：${err && err.message ? err.message : String(err)}`,
        timedOut: false,
        durationMs: 0
      };
    }
  }

  function gradeSubmission(code, testCases, defaultFiles = {}) {
    if (!ensureInit()) {
      return { error: `浏览器内置 Python 引擎未就绪：${initError || "请检查 vendor/brython 资源"}` };
    }
    const cases = Array.isArray(testCases) ? testCases : [];
    const results = [];
    let passedCount = 0;

    for (let idx = 0; idx < cases.length; idx += 1) {
      const c = cases[idx] || {};
      const caseName = String(c.name || `测试用例 ${idx + 1}`);
      const stdinVal = String(c.stdin || "");
      const mergedFiles = {
        ...(defaultFiles && typeof defaultFiles === "object" ? defaultFiles : {}),
        ...(c.files && typeof c.files === "object" ? c.files : {})
      };
      const expected = String(c.expectedStdout || "");
      const mode = String(c.checkMode || "exact");

      const runRes = runCode(code, stdinVal, mergedFiles);
      const matched = Boolean(runRes.ok) && matchOutput(runRes.stdout, expected, mode);
      if (matched) passedCount += 1;

      results.push({
        name: caseName,
        passed: matched,
        actualStdout: normalizeOutput(runRes.stdout),
        expectedStdout: normalizeOutput(expected),
        stderr: runRes.stderr || "",
        timedOut: Boolean(runRes.timedOut),
        durationMs: runRes.durationMs ?? 0
      });
    }

    const total = cases.length;
    return {
      passedAll: total > 0 && passedCount === total,
      passedCount,
      totalCount: total,
      results
    };
  }

  window.StaticPyRunner = {
    init: ensureInit,
    getStatus,
    runCode,
    gradeSubmission,
    normalizeOutput,
    matchOutput
  };
})();
