window.EXAM_SYLLABUS = {
  meta: {
    courseCode: "08074",
    courseName: "计算机高级程序设计",
    examName: "广东省高等教育自学考试《计算机高级程序设计》",
    textbook: "《Python语言程序设计基础教程》（傅清平、李雪斌、徐文胜 编著，清华大学出版社，2022年第1版）",
    credits: 4,
    suggestedHours: 64,
    examDurationMinutes: 150,
    totalScore: 100,
    passScore: 60,
    examType: "闭卷笔试",
    abilityRatios: [
      { level: "识记", percent: 20, desc: "识别和记忆基本概念、定义、语法格式、步骤方法与限定规则" },
      { level: "领会", percent: 30, desc: "理解知识点内涵与外延、区别与联系，能进行简单分析" },
      { level: "简单应用", percent: 30, desc: "运用少量知识点分析执行结果、补充程序空白、编写简单程序" },
      { level: "综合应用", percent: 20, desc: "综合运用多个知识点设计较复杂程序、读取结果或补全代码" }
    ],
    difficultyRatios: [
      { level: "易", percent: 20 },
      { level: "较易", percent: 30 },
      { level: "较难", percent: 30 },
      { level: "难", percent: 20 }
    ],
    excludedSections: [
      { chapter: 5, section: "5.1.4", title: "函数的闭包空间与装饰器" },
      { chapter: 5, section: "5.3.3", title: "非局部变量 (nonlocal)" },
      { chapter: 6, section: "6.3", title: "正则表达式模块 (re)" },
      { chapter: 7, section: "7.3", title: "文件管理 (os / shutil)" }
    ],
    examPaperStructure: [
      { label: "一、单项选择题", count: 20, each: 2, total: 40 },
      { label: "二、填空与程序分析题", count: 10, each: 2, total: 20 },
      { label: "三、简答题", count: 2, each: 5, total: 10 },
      { label: "四、简单设计题", count: 2, each: 8, total: 16 },
      { label: "五、综合设计题", count: 1, each: 14, total: 14 }
    ]
  },

  chapters: [
    {
      id: 1,
      title: "第1章 Python 概述",
      shortTitle: "Python 概述",
      hours: 4,
      purpose: "了解程序基本概念与程序执行方式，熟练掌握开发环境的安装与使用，掌握Python程序的基本语法规则，了解模块概念及扩展库安装和使用。",
      focus: "Python语言的基本语法规则",
      difficulty: "Python模块的使用（import / from...import 与库安装）",
      excluded: [],
      objectives: [
        { topic: "（一）程序", level: "识记", items: ["程序设计语言类型（机器语言、汇编语言、高级语言）", "程序执行方式（编译方式、解释方式、虚拟机工作方式）"] },
        { topic: "（一）程序", level: "领会", items: ["模块的导入和使用"] },
        { topic: "（二）环境安装与使用", level: "识记", items: ["IDLE中Python程序运行方式（交互式与程序文件脚本式）"] },
        { topic: "（三）基本语法规则", level: "领会", items: ["注释（#单行与三引号多行）", "标识符命名规则", "关键字（33个保留字）", "强制缩进", "多行语句（反斜杠\\与括号隐式续行）", "同一行执行多条语句（分号;分隔）"] },
        { topic: "（四）Python模块", level: "识记", items: ["模块的概念（.py源文件）", "扩展库安装（pip install）"] },
        { topic: "（四）Python模块", level: "领会", items: ["math模块常用成员（pi, e, fabs, ceil, floor, trunc, factorial, gcd, sqrt, log, sin等）", "random模块常用函数（seed, random, randint, randrange, uniform, choice, shuffle, sample）"] }
      ],
      notes: [
        "冯·诺依曼计算机工作原理概括为8个字：存储程序、程序控制。",
        "Python执行方式属于虚拟机工作方式（先编译为.pyc字节码，再由Python虚拟机解释执行），同时支持交互式与程序文件（.py）运行。",
        "标识符规则：①首字符必须是字母、汉字或下划线（不能是数字）；②其余字符只能是字母、数字、下划线或汉字；③严格区分大小写；④不能使用Python关键字。",
        "模块导入区别：`import math` 需写 `math.sqrt(4)`；`from math import sqrt` 或 `from math import *` 可直接写 `sqrt(4)`。",
        "高频易混点：`random.randint(a, b)` 包含两端 `[a, b]`；`randrange(start, stop, step)` 不包含 `stop`；`uniform(a, b)` 生成 `[a, b]` 随机实数；`random()` 生成 `[0.0, 1.0)` 小数。"
      ]
    },
    {
      id: 2,
      title: "第2章 Python基本数据类型、表达式和内置函数",
      shortTitle: "数据类型与表达式",
      hours: 8,
      purpose: "了解基本数据类型、常量、变量的概念，掌握Python中各类运算符和表达式的使用，掌握常用内置函数的使用。",
      focus: "数值型数据的描述方法；Python运算符的使用",
      difficulty: "Python常用内置函数的使用（类型转换、eval、输入输出、迭代器等）",
      excluded: [],
      objectives: [
        { topic: "（一）Python数据类型", level: "识记", items: ["组合数据类型的定义", "常量与变量的概念"] },
        { topic: "（一）Python数据类型", level: "领会", items: ["整型（十/二0b/八0o/十六0x进制）、浮点型、复数型（a+bj）、布尔型（True/False）描述方法", "常量及变量的定义与动态类型/多重赋值"] },
        { topic: "（二）运算符与表达式", level: "识记", items: ["运算符的优先级和结合性（表2-8）"] },
        { topic: "（二）运算符与表达式", level: "领会", items: ["位运算符（& | ^ ~ << >>）", "身份运算符（is / is not，比较id内存地址）"] },
        { topic: "（二）运算符与表达式", level: "简单应用", items: ["算术运算符（+ - * / // % **）", "关系运算符（支持链式比较如 13<15>12）", "逻辑运算符（and or not 短路求值与返回值规律）", "成员测试运算符（in / not in）"] },
        { topic: "（三）常用内置函数", level: "识记", items: ["迭代器函数（map / filter / zip / enumerate 等）"] },
        { topic: "（三）常用内置函数", level: "简单应用", items: ["常用数学函数（abs, round, pow, divmod）", "类型转换函数（int, float, complex, str, bool, eval）", "基本输入输出（input 返回字符串, print 的 sep/end 与 format/% 格式化）", "range()、len()、type()、max()、min()、sum()、sorted()"] }
      ],
      notes: [
        "Python采用动态类型：变量无须预先声明类型，直接赋值即创建；支持链式赋值 `x=y=z=10` 与序列解包赋值 `a, b = 1, 2`（注意 `x=(y=z+1)` 语法非法，因为赋值语句不能当表达式）。",
        "真除法 `/` 永远返回浮点数（如 `3/5` 为 `0.6`，`16/4` 为 `4.0`）；整除 `//` 向下取整，若有操作数为浮点则结果为浮点（`15.5//4.5` 为 `3.0`）。",
        "优先级陷阱：`not` 优先级低于算术和比较运算符（`not 3 + 5` 等价于 `not (3 + 5)` 结果为 `False`，而 `(not 3) + 5` 中 `not 3` 为 `False(0)` 结果为 `5`）。`**` 优先级高于负号且右结合。",
        "`x *= x + 1` 等价于 `x = x * (x + 1)`，右侧整体先求值再做复合赋值！",
        "`input()` 无论输入什么都返回字符串 `str`；结合 `eval(input())` 可将输入字符串作为Python表达式求值。"
      ]
    },
    {
      id: 3,
      title: "第3章 程序控制结构",
      shortTitle: "程序控制结构",
      hours: 8,
      purpose: "了解传统流程图和N-S流程图表示方法，熟练掌握单分支、双分支、多分支、嵌套分支及循环控制结构程序设计，掌握异常处理结构。",
      focus: "选择结构程序设计、循环结构程序设计",
      difficulty: "异常处理结构（try...except...else...finally 执行路径）",
      excluded: [],
      objectives: [
        { topic: "（一）控制结构概述", level: "识记", items: ["传统流程图描述方法（起止框、菱形判断框、矩形处理框、平行四边形输入输出框、流程线）", "N-S流程图描述方法（盒图，取消流程线，纯矩形嵌套体现结构化）"] },
        { topic: "（二）选择结构", level: "综合应用", items: ["单分支（if）、双分支（if-else / 条件表达式）、多分支（if-elif-else）、嵌套分支程序设计"] },
        { topic: "（三）循环控制结构", level: "简单应用", items: ["break（跳出本层循环）、continue（跳过本次循环剩余语句进入下一次）、循环的else子句（正常结束循环才执行，被break打断则不执行）"] },
        { topic: "（三）循环控制结构", level: "综合应用", items: ["while循环、for循环简单及多重循环程序设计（素数、完数、水仙花数、百钱买百鸡、级数求和等）"] },
        { topic: "（四）异常处理结构", level: "识记", items: ["异常的分类（教材3.4.1分两类：语法错误与逻辑错误；常见异常如ZeroDivisionError, IndexError, ValueError, TypeError, AttributeError等）"] },
        { topic: "（四）异常处理结构", level: "简单应用", items: ["try...except、try...except...else（无异常时执行else）、try...except...else...finally（无论是否异常finally都必执行）"] }
      ],
      notes: [
        "真值判断陷阱：`x = 'False'` 是非空字符串，布尔值为 `True`！仅有 `False, None, 0, 0.0, '', [], (), {}, set()` 等空/零值为 `False`。",
        "条件表达式写法：`a if cond else b`。多分支关键字必须写 `elif`，不能写 `else if`。",
        "循环 `else` 子句常与 `break` 配对判断素数：当内层循环正常走完未触发 `break` 时执行 `else`。",
        "异常处理三句诀：`try` 放可能出错代码；`except` 捕获对应异常才执行；`else` 仅当 `try` 未抛异常时执行；`finally` 无论异常是否发生（哪怕被捕获或未捕获）总会执行，常用于释放资源。"
      ]
    },
    {
      id: 4,
      title: "第4章 组合数据类型",
      shortTitle: "组合数据类型",
      hours: 8,
      purpose: "了解组合数据类型分类，掌握列表、元组、集合、字典的创建、索引/切片访问与常用方法操作，能综合运用它们解决实际问题。",
      focus: "列表、元组、集合、字典的创建、访问及操作方法",
      difficulty: "列表、元组、集合、字典的综合运用及列表/字典推导式",
      excluded: [],
      objectives: [
        { topic: "（一）组合数据类型概述", level: "识记", items: ["组合数据类型3大分类：序列类型（列表、元组、字符串）、集合类型（集合）、映射类型（字典）"] },
        { topic: "（二）列表类型", level: "领会", items: ["列表创建与[]、索引与切片（含步长与切片赋值扩展/删除）、append/extend/insert/remove/pop/clear/sort/reverse/del"] },
        { topic: "（二）列表类型", level: "综合应用", items: ["运用列表及列表推导式解决实际问题（约瑟夫环、元素移位等）"] },
        { topic: "（三）元组类型", level: "领会", items: ["元组创建与单元素元组逗号 (1,)、不可变特性、索引切片与连接操作"] },
        { topic: "（三）元组类型", level: "综合应用", items: ["运用元组及序列解包解决实际问题"] },
        { topic: "（四）集合类型", level: "领会", items: ["集合创建 set()（注意{}是空字典！）、元素唯一且须不可变、并| 交& 差- 对称差^ 与 add/update/remove/discard"] },
        { topic: "（四）集合类型", level: "综合应用", items: ["运用集合去重及集合运算解决实际问题"] },
        { topic: "（五）字典类型", level: "领会", items: ["字典键值对创建（键须不可变）、d[k] vs d.get(k, default)、keys()/values()/items()"] },
        { topic: "（五）字典类型", level: "综合应用", items: ["运用字典统计词频/字符频次及排序输出"] }
      ],
      notes: [
        "可变 vs 不可变（高频考点！）：不可变类型包括 `int, float, complex, bool, str, tuple`（可作字典的键和集合的元素）；可变类型包括 `list, dict, set`（不能作字典键或集合元素）。",
        "列表操作高频区别：`append([7,9])` 把整个列表作为单个元素追加；`extend([7,9])` 或 `ls[len(ls):] = [7,9]` 把元素逐个追加；`remove(x)` 仅删除第一个匹配的 `x`。",
        "切片越界容错：`x = [3, 5, 7]` 时 `x[10:]` 不会报 `IndexError`，而是安全返回空列表 `[]`！",
        "字典排序与聚合：`sum(d)` 对字典的**键**求和，求和值需写 `sum(d.values())`；`sorted(d)` 对键排序，`sorted(d.items(), key=lambda item: item[1])` 按值排序。"
      ]
    },
    {
      id: 5,
      title: "第5章 函数",
      shortTitle: "函数",
      hours: 6,
      purpose: "掌握函数定义与调用、递归、四种形参与实参解包传递规则、全局变量与局部变量作用域，理解并会用lambda匿名函数。",
      focus: "函数的定义及调用；参数的传递（位置/关键字/默认/可变长与解包）",
      difficulty: "运用函数与递归进行模块化程序设计",
      excluded: ["5.1.4 函数的闭包空间与装饰器（不纳入考核范围）", "5.3.3 非局部变量 nonlocal（不纳入考核范围）"],
      objectives: [
        { topic: "（一）函数的定义与调用", level: "识记", items: ["函数的概念与作用（代码复用、模块化、功能相对独立）"] },
        { topic: "（一）函数的定义与调用", level: "领会", items: ["def定义与return返回值（无return默认返回None）", "函数嵌套调用与递归调用"] },
        { topic: "（一）函数的定义与调用", level: "简单应用", items: ["运用递归函数解决问题（如阶乘、最大公约数gcd、斐波那契）"] },
        { topic: "（一）函数的定义与调用", level: "综合应用", items: ["运用函数进行模块化程序设计（质因子分解、自幂数/水仙花数、回文/对称素数等）"] },
        { topic: "（二）参数传递", level: "识记", items: ["形参（定义时）与实参（调用时）的概念"] },
        { topic: "（二）参数传递", level: "领会", items: ["4种形参：位置形参、带默认值形参、*args（接收多余位置实参打包为元组）、**kwargs（接收多余关键字实参打包为字典）"] },
        { topic: "（二）参数传递", level: "简单应用", items: ["实参传递规则（先位置后关键字）与实参解包（*序列解包位置实参、**字典解包关键字实参）"] },
        { topic: "（三）变量作用域", level: "识记", items: ["变量作用域类型（大纲要求全局与局部；注：5.3.3非局部变量nonlocal不考）"] },
        { topic: "（三）变量作用域", level: "领会", items: ["全局变量与局部变量的作用域、在函数内修改全局变量需用 global 声明"] },
        { topic: "（四）lambda表达式", level: "领会", items: ["lambda 形参: 表达式 的定义及作为 sorted/map/filter 的 key 或函数参数调用"] }
      ],
      notes: [
        "参数顺序铁律：定义形参顺序为 `(位置参数, 默认参数, *args, **kwargs)`；调用传参顺序为 `先位置实参，后关键字实参`。",
        "形参 vs 实参传递效应：不可变对象（数字/字符串/元组）在函数内重新赋值不影响外层实参；可变对象（列表/字典）就地修改内容（如 `append`）会反映到外部。",
        "作用域重点：`global x` 允许在函数内绑定/修改全局变量；若未声明 `global` 却在函数内直接写 `x = x + 1` 或 `x, y = y, x` 会引发 `UnboundLocalError`。",
        "大纲减负提示：教材 5.1.4 闭包空间与装饰器、5.3.3 `nonlocal` 语句明确不纳入考核范围！"
      ]
    },
    {
      id: 6,
      title: "第6章 字符串和正则表达式",
      shortTitle: "字符串",
      hours: 6,
      purpose: "了解字符串编码与解码（Unicode/UTF-8/GBK）、常见转义字符，掌握字符串运算、常用内置函数及 str 对象各种处理方法。（注：6.3正则表达式不纳入考核范围）",
      focus: "字符串的运算；字符串处理常用内置函数",
      difficulty: "str字符串对象的拆分、连接、查找、替换、测试与格式化方法",
      excluded: ["6.3 正则表达式模块 re（明确不纳入考核范围！）"],
      objectives: [
        { topic: "（一）字符串概述", level: "识记", items: ["常见转义字符（\\n换行, \\t制表, \\b退格, \\\\反斜杠, \\'单引号, \\\"双引号, \\xHH, \\uHHHH）"] },
        { topic: "（一）字符串概述", level: "领会", items: ["字符串的表示（单/双/三引号与原始字符串 r'...'）与 Unicode / UTF-8 / GBK 编码解码（encode / decode）"] },
        { topic: "（一）字符串概述", level: "简单应用", items: ["字符串的运算（+连接、*重复、in成员、切片[::-1]逆序、按字符编码比大小）"] },
        { topic: "（二）字符串函数与方法", level: "领会", items: ["常用内置函数：len, ord, chr, str, eval, format"] },
        { topic: "（二）字符串函数与方法", level: "简单应用", items: ["拆分与连接：split, rsplit, partition, rpartition, join", "查找与替换：find, rfind, index, count, replace", "测试串方法：isdigit, isalpha, isalnum, isupper, islower, isspace, startswith, endswith", "格式化方法：format() / f-string / % 与 center/ljust/zfill/strip/lstrip/rstrip", "大小写与字符映射：upper, lower, title, swapcase, maketrans, translate"] }
      ],
      notes: [
        "字符串不可变性：任何 `replace/upper/strip` 都**不修改原串**，必须接收新返回值！",
        "`find()` 与 `index()` 核心区别：找不到子串时，`find()` 返回 `-1`，而 `index()` 抛出 `ValueError` 异常。",
        "`split()` 不传参数默认按任意连续空白字符（空格、`\\t`、`\\n`等）分割且自动剔除空串；传参如 `s.split(',')` 则严格按单个逗号分割。",
        "编码与转换：`str.encode('utf-8')` 生成 `bytes`（编码），`bytes.decode('utf-8')` 转回 `str`（解码）；`ord('A')=65`, `chr(65)='A'`。",
        "大纲减负提示：第6章虽标题含正则表达式，但考核说明明确规定 **6.3 正则表达式模块不纳入考核范围**！"
      ]
    },
    {
      id: 7,
      title: "第7章 文件",
      shortTitle: "文件与数据维度",
      hours: 8,
      purpose: "了解文件分类（文本/二进制）与基本处理流程，熟练掌握open打开模式、关闭(close/with)、读写与定位(seek)，掌握一维/二维/高维数据及CSV/JSON处理。（注：7.3文件管理不考）",
      focus: "文件处理流程（打开-处理-关闭）；文件打开模式（r/w/a/t/b/+）",
      difficulty: "文件读写方法及综合应用（如相对路径按行读文件并统计处理）",
      excluded: ["7.3 文件管理（os / shutil 等系统目录管理操作不纳入考核范围）"],
      objectives: [
        { topic: "（一）文件基本处理", level: "识记", items: ["文件类型（文本文件与二进制文件，根本区别在于是否使用字符编码）", "文件基本处理流程（打开 -> 处理 -> 关闭）"] },
        { topic: "（一）文件基本处理", level: "领会", items: ["文件打开模式：r只读（文件须存在）、w覆盖写（不存在创建）、a追加写、t文本（默认）、b二进制、+读写组合；r+与w+核心差异"] },
        { topic: "（一）文件基本处理", level: "综合应用", items: ["open()、close()与上下文管理器 with open() as f", "读方法 read([size]) / readline() / readlines() / 直接遍历文件对象 for line in f", "写方法 write(s) / writelines(lines) 及 seek(offset) 文件指针定位"] },
        { topic: "（二）数据维度", level: "识记", items: ["一维数据（线性序列，如列表）、二维数据（表格，二维列表）、高维数据（以键值对组织，如字典/JSON/XML）"] },
        { topic: "（二）数据维度", level: "领会", items: ["CSV文件格式与 csv 模块（csv.reader, csv.writer, newline=''）", "JSON格式与 json 模块（dumps, dump, loads, load，将JSON转为Python字典或列表）"] }
      ],
      notes: [
        "经典大纲综合设计题：`open('data.txt', 'r', encoding='utf-8')` 使用相对路径按行读取文件，配合自定义函数统计每行大写字母个数。",
        "`r+` vs `w+` 重点区分：`r+` 要求文件已存在，打开后不清空原内容，从头覆盖；`w+` 若文件存在则先清空原有内容，不存在则新建。",
        "`writelines(['北京', '上海'])` **不会自动添加换行符**！若需逐行写入，需在每项末尾加 `'\\n'`。",
        "使用 `csv.writer` 打开文件时必须加 `newline=''`，防止 Windows 下写入空行；使用 `with open(...) as f:` 可保证即使抛异常文件也会自动关闭。",
        "高维数据定义（教材原文）：高维数据的特征是“**键值对**”，典型如 JSON 和 XML/HTML。"
      ]
    },
    {
      id: 8,
      title: "第8章 Python面向对象编程",
      shortTitle: "面向对象编程",
      hours: 8,
      purpose: "理解面向对象编程思想及与面向过程的区别，掌握类与实例的定义创建、公有/私有成员、实例/类/静态方法、继承多态及特殊方法重载。",
      focus: "面向对象概念（类、对象、封装、继承、多态）；类的定义",
      difficulty: "类方法（@classmethod）与静态方法（@staticmethod）、特殊方法重载",
      excluded: [],
      objectives: [
        { topic: "（一）面向对象概述", level: "识记", items: ["面向过程与面向对象的区别", "核心概念：对象（属性+方法）、类（抽象模板）、封装、继承、多态"] },
        { topic: "（二）类对象与实例对象", level: "识记", items: ["对象的结构（类属性、实例属性、方法）"] },
        { topic: "（二）类对象与实例对象", level: "领会", items: ["class 定义类（注意小写class！）、构造方法 __init__(self, ...)、__new__()、实例的创建与访问"] },
        { topic: "（三）对象成员", level: "识记", items: ["私有成员（双下划线开头且不以双下划线结尾，如 __x）与公有成员"] },
        { topic: "（三）对象成员", level: "领会", items: ["类方法（@classmethod, 第一个形参为cls，只访问类成员）", "静态方法（@staticmethod, 无默认self/cls形参，调用需显式传全部参数）"] },
        { topic: "（三）对象成员", level: "简单应用", items: ["类属性（所有实例共享）vs 实例属性（各实例独立，self.x）的定义与访问", "实例方法定义与调用"] },
        { topic: "（四）继承和多态", level: "识记", items: ["继承（复用父类成员，class 子类(父类):）与多态概念", "常用特殊重载方法：__init__, __del__, __repr__, __str__, __add__, __sub__, __mul__, __ne__, __contains__, __call__"] },
        { topic: "（四）继承和多态", level: "领会", items: ["子类继承与 super().__init__() 调用父类构造", "方法重写与特殊运算符重载"] }
      ],
      notes: [
        "【大纲简答题原题】面向对象 vs 面向过程：面向过程以功能/过程为中心，函数与数据相对分离，适合简单问题；面向对象以对象为中心，将数据（属性）和操作数据的函数（方法）封装为一个整体，更利于代码复用、扩展和维护大型复杂系统。",
        "三种方法区分（高频难题）：\n① 实例方法：第一形参 `self`，由实例调用自动绑定当前实例；\n② 类方法：`@classmethod`，第一形参 `cls`，只能访问类成员不能访问实例成员；\n③ 静态方法：`@staticmethod`，无默认绑定对象形参，行为类似普通函数，所有参数需显式传入。",
        "特殊方法：`!=` 对应 `__ne__`，`in` 对应 `__contains__`，`+` 对应 `__add__`，`-` 对应 `__sub__`，`*` 对应 `__mul__`，打印对象对应 `__repr__` / `__str__`，构造方法恒为 `__init__`（`__new__` 在前创建对象，`__init__` 初始化）。"
      ]
    },
    {
      id: 9,
      title: "第9章 科学计算与可视化",
      shortTitle: "科学计算与可视化",
      hours: 8,
      purpose: "掌握numpy数组创建、属性、运算与访问，掌握pandas中Series与DataFrame的创建、loc/iloc访问、统计及排序，了解matplotlib绘图步骤及基本图表绘制。",
      focus: "DataFrame数据创建及访问（loc / iloc / 列访问 / 统计排序）",
      difficulty: "可视化图形绘制（pyplot 6步骤、subplot、plot/bar/scatter）",
      excluded: [],
      objectives: [
        { topic: "（一）数值计算模块 numpy", level: "识记", items: ["ndarray基本属性：ndim（维数）、shape（形状元组）、size（元素总数）、dtype（数据类型）"] },
        { topic: "（一）数值计算模块 numpy", level: "领会", items: ["数组按元素四则运算与广播、dot()内积/矩阵乘、resize()/sum(axis=0/1)/where()"] },
        { topic: "（一）数值计算模块 numpy", level: "简单应用", items: ["数组创建：np.array, zeros, ones, arange, linspace, random.randint/randn", "访问元素：切片 a[:, i]、布尔索引 x[x<5]"] },
        { topic: "（二）数据分析模块 pandas", level: "识记", items: ["Series一维带标签数组结构", "DataFrame二维表格型数据结构（行索引index + 列索引columns）"] },
        { topic: "（二）数据分析模块 pandas", level: "简单应用", items: ["Series创建与标签/下标访问", "DataFrame创建（字典/列表）与访问：df['列名']、标签访问器 df.loc[行,列]、下标访问器 df.iloc[行,列]"] },
        { topic: "（二）数据分析模块 pandas", level: "领会", items: ["DataFrame统计（describe, sum, mean, median, max, min, idxmin, groupby, Series.map）", "DataFrame排序（sort_index, sort_values(by=..., ascending=...)）"] },
        { topic: "（三）数据可视化模块 matplotlib", level: "识记", items: ["pyplot图像制作6步骤：准备数据→plt.figure()创建窗口→plt.subplot()创建绘图区域→绘制图形→添加标题/标签/图例→plt.show()显示"] },
        { topic: "（三）数据可视化模块 matplotlib", level: "领会", items: ["折线图 plt.plot()、柱形图 plt.bar()、散点图 plt.scatter() 及 plt.text() 添加数据标签"] }
      ],
      notes: [
        "NumPy轴向规律（极易混）：对于二维数组，**`axis=0` 跨行按列计算**（纵向压缩，返回每列结果）；**`axis=1` 跨列按行计算**（横向压缩，返回每行结果）。",
        "DataFrame 访问铁律：直接写 `df['列名']` 取的是**列**而非行（区别于 Series 的 `se[n]` 按标签取元素）；取行必须用 `df.loc[行标签]` 或 `df.iloc[整型下标]`！",
        "`loc` vs `iloc` 切片差异：`loc['李四':'赵六']` 包含闭区间右端点 `'赵六'`；`iloc[1:3]` 左闭右开不包含下标 3。",
        "`plt.subplot(2, 3, 4)` 可简写为 `plt.subplot(234)`，表示将画布分为2行3列共6区，当前激活第4区（第二行第1列）。"
      ]
    }
  ],

  cheatsheets: {
    keywords: [
      "False", "None", "True", "and", "as", "assert", "break", "class",
      "continue", "def", "del", "elif", "else", "except", "finally", "for",
      "from", "global", "if", "import", "in", "is", "lambda", "nonlocal",
      "not", "or", "pass", "raise", "return", "try", "while", "with", "yield"
    ],
    operators: [
      { priority: 1, name: "圆括号", ops: "( )", assoc: "无" },
      { priority: 2, name: "乘方（幂运算）", ops: "**", assoc: "右" },
      { priority: 3, name: "按位取反", ops: "~", assoc: "右" },
      { priority: 4, name: "符号运算符", ops: "+（正号）、-（负号）", assoc: "右" },
      { priority: 5, name: "乘除整除取余", ops: "*、/、//、%", assoc: "左" },
      { priority: 6, name: "加减", ops: "+、-", assoc: "左" },
      { priority: 7, name: "位移", ops: ">>、<<", assoc: "左" },
      { priority: 8, name: "按位与", ops: "&", assoc: "左" },
      { priority: 9, name: "按位异或", ops: "^", assoc: "左" },
      { priority: 10, name: "按位或", ops: "|", assoc: "左" },
      { priority: 11, name: "比较运算符（支持链式）", ops: "==、!=、>、>=、<、<=", assoc: "左" },
      { priority: 12, name: "身份运算符", ops: "is、is not", assoc: "左" },
      { priority: 13, name: "成员运算符", ops: "in、not in", assoc: "左" },
      { priority: 14, name: "逻辑非", ops: "not", assoc: "右" },
      { priority: 15, name: "逻辑与", ops: "and", assoc: "左" },
      { priority: 16, name: "逻辑或", ops: "or", assoc: "左" }
    ],
    mathRandom: [
      { mod: "math", name: "pi / e / inf / nan", desc: "圆周率 / 自然常数 e / 正无穷大 / 非浮点数 NaN" },
      { mod: "math", name: "fabs(x) / sqrt(x)", desc: "浮点绝对值 / 平方根（返回 float）" },
      { mod: "math", name: "ceil(x) / floor(x) / trunc(x)", desc: "向上取整 / 向下取整 / 截断取整数部分" },
      { mod: "math", name: "factorial(x) / gcd(x, y)", desc: "计算 x! / 计算最大公约数" },
      { mod: "math", name: "exp(x) / log(x) / log2(x) / log10(x)", desc: "e 的 x 次幂 / 对数函数" },
      { mod: "math", name: "sin(x) / cos(x) / degrees(x) / radians(x)", desc: "三角函数（弧度制）及角度弧度互转" },
      { mod: "random", name: "seed(a=None)", desc: "初始化随机数种子（默认系统时间）" },
      { mod: "random", name: "random()", desc: "生成 [0.0, 1.0) 范围的随机小数" },
      { mod: "random", name: "randint(a, b)", desc: "生成 [a, b] 闭区间内的随机整数（含 a 与 b）" },
      { mod: "random", name: "randrange(start, stop[, step])", desc: "生成 [start, stop) 半开区间的随机整数" },
      { mod: "random", name: "uniform(a, b)", desc: "生成 [a, b] 范围内的随机实数" },
      { mod: "random", name: "choice(seq) / shuffle(seq) / sample(seq, k)", desc: "随机取1个 / 原地打乱序列 / 无放回抽样 k 个返回列表" }
    ],
    fileModes: [
      { mode: "r", desc: "读模式（默认），文件不存在时触发 FileNotFoundError/OSError" },
      { mode: "w", desc: "写模式，文件存在则先清空覆盖，不存在则新建" },
      { mode: "a", desc: "追加模式，文件存在则在末尾追加（write始终写到末尾），不存在则新建" },
      { mode: "t", desc: "文本模式（默认），读写 str 字符流并按字符编码编解码" },
      { mode: "b", desc: "二进制模式，直接读写 bytes 字节流，不作编码转换" },
      { mode: "+", desc: "必须与 r/w/a 组合（如 r+、w+、a+），同时支持读写功能" }
    ],
    oopSpecialMethods: [
      { method: "__new__(cls, ...)", desc: "在 __init__ 之前调用，负责分配并创建实例对象" },
      { method: "__init__(self, ...)", desc: "构造方法，初始化新建的实例属性" },
      { method: "__del__(self)", desc: "析构方法，对象引用计数归零即将被回收销毁前调用" },
      { method: "__repr__(self) / __str__(self)", desc: "返回对象字符串表示，用于 print() 与交互式显示" },
      { method: "__add__ / __sub__ / __mul__ / __truediv__", desc: "分别重载 +、-、*、/ 算术运算符" },
      { method: "__eq__ / __ne__ / __lt__ / __le__ / __gt__ / __ge__", desc: "分别重载 ==、!=、<、<=、>、>= 关系运算符" },
      { method: "__contains__(self, item)", desc: "重载成员运算符 in / not in" },
      { method: "__call__(self, ...)", desc: "使类的实例可以像函数一样被括号调用" }
    ],
    builtins: [
      { name: "abs(x)", cat: "数学", desc: "求绝对值；若 x 为复数，返回复数的模" },
      { name: "divmod(a, b)", cat: "数学", desc: "返回包含商和余数的元组 (a // b, a % b)" },
      { name: "pow(x, y)", cat: "数学", desc: "返回 x 的 y 次幂（可传第3个取模参数）" },
      { name: "round(x[, n])", cat: "数学", desc: "按银行家舍入返回浮点数 x 保留 n 位小数的近似值" },
      { name: "max() / min() / sum()", cat: "统计", desc: "返回序列最大值、最小值与数值序列求和（支持 key 参数）" },
      { name: "int(x[, base]) / float(x) / complex()", cat: "转换", desc: "转为整型（支持2/8/16等进制字符串）、浮点型或复数" },
      { name: "str(x) / bool(x) / bin(x) / oct(x) / hex(x)", cat: "转换", desc: "转字符串、布尔值、二进制'0b'、八进制'0o'、十六进制'0x'" },
      { name: "ord(c) / chr(i) / ascii(x) / repr(x)", cat: "字符", desc: "字符↔Unicode编码互转；返回ASCII/字符串表示" },
      { name: "list() / tuple() / set() / dict() / frozenset()", cat: "容器", desc: "构造或转换列表、元组、集合、字典、不可变集合" },
      { name: "input([prompt]) / print(..., sep=' ', end='\\n')", cat: "I/O", desc: "读取标准输入返回str；格式化打印到标准输出" },
      { name: "open(file, mode='r', encoding=...)", cat: "文件", desc: "打开文件并返回文件对象，失败抛 OSError" },
      { name: "eval(expr) / exec(stmt)", cat: "求值", desc: "eval求值字符串表达式并返回结果；exec执行动态Python语句" },
      { name: "range(start, stop[, step])", cat: "迭代", desc: "生成整数可迭代序列 [start, stop)" },
      { name: "enumerate(seq[, start=0]) / zip(*iters)", cat: "迭代", desc: "同时返回(下标, 元素)元组；将多个序列对应元素打包为元组" },
      { name: "map(fn, iter) / filter(fn, iter) / sorted() / reversed()", cat: "迭代", desc: "映射、过滤、返回新排序列表、返回反转迭代器" },
      { name: "all(iter) / any(iter) / iter() / next()", cat: "迭代", desc: "全真判True / 任一为真判True / 获取与推进迭代器" },
      { name: "len(x) / type(x) / id(x) / dir([obj]) / help()", cat: "内省", desc: "长度、类型、内存地址、成员列表、帮助文档" },
      { name: "isinstance(obj, cls) / issubclass(sub, cls)", cat: "对象", desc: "判断对象类型（含继承）/ 判断类的继承关系" },
      { name: "hasattr / getattr / setattr / delattr", cat: "对象", desc: "动态判断、获取、设置、删除对象属性" },
      { name: "classmethod / staticmethod / property / super()", cat: "对象", desc: "声明类方法/静态方法/属性描述符及调用父类方法" }
    ]
  }
};
