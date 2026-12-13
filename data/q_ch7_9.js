window.EXAM_QUESTIONS = window.EXAM_QUESTIONS || [];

window.EXAM_QUESTIONS.push(
  // ================= 第7章 文件 =================
  {
    id: "ch7-fill-01",
    chapter: 7,
    section: "7.1.1",
    type: "fill",
    examCategory: "填空与程序分析题",
    ability: "识记",
    difficulty: "易",
    source: "教材原题",
    inSyllabus: true,
    prompt: "文本文件是由 ______ 构成的，二进制文件可以看成 ______ 形式；Python 对文件处理的基本流程是“______ — 处理 — ______”。",
    answer: [
      { label: "文本", accepted: ["字符", "字符流", "ASCII或Unicode字符"], display: "字符（流）" },
      { label: "二进制", accepted: ["字节流", "字节", "字节序列"], display: "字节流" },
      { label: "流程1", accepted: ["打开"], display: "打开" },
      { label: "流程2", accepted: ["关闭"], display: "关闭" }
    ],
    explanation: "教材 7.1.1：文本文件与二进制文件的根本区别在于是否采用字符编码——文本文件表示为字符流，二进制文件表示为字节流；处理流程统一为“打开—处理—关闭”。"
  },
  {
    id: "ch7-fill-02",
    chapter: 7,
    section: "7.1.2",
    type: "fill",
    examCategory: "填空与程序分析题",
    ability: "领会",
    difficulty: "易",
    source: "教材原题",
    inSyllabus: true,
    prompt: "要移动已打开文件的文件位置指针，应使用文件对象的 ______ 方法；对 JSON 文件内容进行处理，一般要先转换为 Python 程序中的 ______ 和 ______ 类型的数据。",
    answer: [
      { label: "指针定位", accepted: ["seek", "seek()"], display: "seek()" },
      { label: "类型1", accepted: ["列表", "list"], display: "列表" },
      { label: "类型2", accepted: ["字典", "dict"], display: "字典" }
    ],
    explanation: "file.seek(offset) 用于移动文件读写指针位置（如 seek(0) 回到文件开头）；json.load()/loads() 将 JSON 数据反序列化为 Python 字典或列表。"
  },
  {
    id: "ch7-fill-03",
    chapter: 7,
    section: "7.3.1",
    type: "fill",
    examCategory: "填空与程序分析题",
    ability: "识记",
    difficulty: "较易",
    source: "教材原题",
    inSyllabus: false,
    outOfScopeReason: "教材 7.3（文件管理 os/shutil 模块）大纲规定不纳入考核范围",
    prompt: "【选修/7.3不考】______ 模块的 splitext() 方法可以得到文件的扩展名；______ 模块的 listdir() 方法可以得到某目录下所有目录项组成的列表。",
    answer: [
      { label: "扩展名", accepted: ["os.path"], display: "os.path" },
      { label: "目录项", accepted: ["os"], display: "os" }
    ],
    explanation: "os.path.splitext() 分离文件名与扩展名，os.listdir() 列出目录下文件名列表。注意：考纲已明确 7.3 文件管理不纳入考核。"
  },
  {
    id: "ch7-mcq-01",
    chapter: 7,
    section: "7.1.1",
    type: "mcq",
    examCategory: "单项选择题",
    ability: "识记",
    difficulty: "易",
    source: "考纲同步梳理",
    inSyllabus: true,
    prompt: "Python 中文本文件与二进制文件的根本区别在于（ ）。",
    options: [
      "A. 文件扩展名是否以 .txt 结尾",
      "B. 文件内容是否采用了字符编码",
      "C. 文件大小是否超过 1MB",
      "D. 是否只能用记事本打开"
    ],
    answer: 1,
    explanation: "教材 7.1.1 原文：文本文件和二进制文件的根本区别在于文件内容是否采用了字符编码。"
  },
  {
    id: "ch7-mcq-02",
    chapter: 7,
    section: "7.1.2",
    type: "mcq",
    examCategory: "单项选择题",
    ability: "领会",
    difficulty: "易",
    source: "考纲同步梳理",
    inSyllabus: true,
    prompt: "使用 `open('data.txt', 'a')` 打开文件时，如果 `data.txt` 文件原本已存在且包含内容，则下列说法正确的是（ ）。",
    options: [
      "A. 抛出 FileExistsError 异常",
      "B. 原有内容会被立即清空覆盖",
      "C. 文件指针定位到末尾，写入内容自动追加到文件末尾",
      "D. 既可以从任意位置读写，也会清空原文件"
    ],
    answer: 2,
    explanation: "模式 'a' 为追加模式：若文件存在则保留原内容并将新写入内容追加在末尾；若不存在则创建新文件。"
  },
  {
    id: "ch7-mcq-03",
    chapter: 7,
    section: "7.1.2",
    type: "mcq",
    examCategory: "单项选择题",
    ability: "简单应用",
    difficulty: "较易",
    source: "考纲同步梳理",
    inSyllabus: true,
    prompt: "执行下列代码后，文件 `out.txt` 中的内容共有几行？（ ）",
    code: "with open('out.txt', 'w', encoding='utf-8') as f:\n    f.writelines(['北京', '上海', '广州'])",
    options: ["A. 1行（北京上海广州连在一起）", "B. 3行", "C. 4行", "D. 语法错误，writelines 只能传字符串"],
    answer: 0,
    explanation: "教材例 7-6 重点！file.writelines(list) 只是将列表中的字符串依次写入文件，并不会自动在元素末尾添加换行符 '\\n'，故全部写在同一行。"
  },
  {
    id: "ch7-mcq-04",
    chapter: 7,
    section: "7.2.1",
    type: "mcq",
    examCategory: "单项选择题",
    ability: "识记",
    difficulty: "易",
    source: "考纲同步梳理",
    inSyllabus: true,
    prompt: "按照教材 7.2 节对数据维度的划分，以“键值对（key: value）”形式组织和描述的数据称为（ ）。",
    options: ["A. 一维数据", "B. 二维数据", "C. 高维数据", "D. 二进制流数据"],
    answer: 2,
    explanation: "教材 7.2.1 原文：一维数据是线性有序或无序数据；二维数据类似表格；高维数据的特征是“键值对”，典型格式为 JSON 和 XML/HTML。"
  },
  {
    id: "ch7-mcq-05",
    chapter: 7,
    section: "7.2.4",
    type: "mcq",
    examCategory: "单项选择题",
    ability: "领会",
    difficulty: "较易",
    source: "考纲同步梳理",
    inSyllabus: true,
    prompt: "关于 Python 标准库 json 模块的常用方法，下列说法错误的是（ ）。",
    options: [
      "A. json.dumps(obj) 将字典或列表序列化为 JSON 字符串返回",
      "B. json.loads(s) 将 JSON 字符串反序列化为 Python 对象",
      "C. json.dump(obj, fp) 将对象序列化并写入已打开的文件 fp",
      "D. json.load(s) 可直接传入普通字符串 s 而无需打开文件"
    ],
    answer: 3,
    explanation: "记忆口诀：带 s（dumps / loads）操作内存字符串 str，不带 s（dump / load）操作文件指针对象 fp！"
  },
  {
    id: "ch7-short-01",
    chapter: 7,
    section: "7.1.2",
    type: "short",
    examCategory: "简答题",
    ability: "领会",
    difficulty: "较易",
    source: "教材原题",
    inSyllabus: true,
    prompt: "【教材第7章思考题第1题】文件打开模式 'r+' 和 'w+' 都允许对文件进行读写，二者完全等价吗？请说明原因。",
    answer: "不完全等价，主要区别有两点：\n1. 对文件存在性的要求不同：'r+' 要求目标文件必须已经存在，若文件不存在会抛出 FileNotFoundError；而 'w+' 在文件不存在时会自动新建文件。\n2. 对原文件内容的处理不同：'r+' 打开时不会清空原文件内容（指针初始在文件头，写入从当前位置覆盖）；而 'w+' 若打开已存在的文件，会立即将其原有内容全部清空截断。",
    keyPoints: ["明确回答不等价", "'r+'要求文件必须存在否则报错，'w+'不存在会新建", "'r+'不清空原内容，'w+'打开已存在文件会立即清空原有内容"],
    explanation: "对应考纲第七章（一）领会要求：文件打开模式（教材 7.1.2 与章末思考题第1题）。"
  },
  {
    id: "ch7-code-01",
    chapter: 7,
    section: "7.1.2",
    type: "code",
    examCategory: "综合设计题",
    ability: "综合应用",
    difficulty: "较难",
    source: "大纲样题",
    inSyllabus: true,
    prompt: "【大纲样题·综合设计题】编写程序，按行读取数据文件中的字符串，输出每一行字符串中大写字母的个数。\n要求：\n1. 数据文件名为 `data.txt`；\n2. 使用相对路径读取文件（数据文件与源代码在同一文件夹，建议使用 utf-8 编码）；\n3. 求字符串中大写字母个数必须以自定义函数方式实现；\n4. 每读取一行，输出该行的大写字母个数（整数，每行输出一个整数）。",
    starterCode: "def count_upper(line):\n    # 统计单行字符串 line 中的大写字母个数并返回\n    pass\n\nwith open('data.txt', 'r', encoding='utf-8') as f:\n    for line in f:\n        print(count_upper(line))\n",
    referenceCode: "def count_upper(line):\n    cnt = 0\n    for ch in line:\n        if 'A' <= ch <= 'Z':  # 或 ch.isupper()\n            cnt += 1\n    return cnt\n\nwith open('data.txt', 'r', encoding='utf-8') as f:\n    for line in f:\n        print(count_upper(line))\n",
    virtualFiles: {
      "data.txt": "Hello Python 08074\nGuangDong SelfExam\nno upper case here\nABC_xyz_123\n"
    },
    testCases: [
      {
        name: "默认 data.txt (4行测试)",
        stdin: "",
        files: { "data.txt": "Hello Python 08074\nGuangDong SelfExam\nno upper case here\nABC_xyz_123\n" },
        expectedStdout: "2\n4\n0\n3",
        checkMode: "exact"
      },
      {
        name: "含空白行与符号测试",
        stdin: "",
        files: { "data.txt": "PYTHON3\n\nAbC dEf G\n" },
        expectedStdout: "6\n0\n4",
        checkMode: "exact"
      }
    ],
    explanation: "大纲附录综合设计题原题！要点：① 相对路径 open('data.txt', 'r', encoding='utf-8')；② with 语句保证文件自动关闭；③ 按行迭代文件对象；④ 使用独立函数实现大写字母计数（用 'A'<=ch<='Z' 或 ch.isupper()）。"
  },
  {
    id: "ch7-code-02",
    chapter: 7,
    section: "7.2.4",
    type: "code",
    examCategory: "简单设计题",
    ability: "综合应用",
    difficulty: "较易",
    source: "教材例7-7/7-9改编",
    inSyllabus: true,
    prompt: "使用相对路径读取同目录下以分号 `;` 分隔的二维 CSV 文件 `scores.csv`（utf-8 编码，第一行为表头，后续每行为“姓名;语文;数学”），跳过表头，计算并依次输出每位同学的总分（整数，格式为 `姓名:总分`）。",
    starterCode: "with open('scores.csv', 'r', encoding='utf-8') as f:\n    lines = f.readlines()\n# 跳过第1行表头，逐行按 ';' 分割并计算总分\n",
    referenceCode: "with open('scores.csv', 'r', encoding='utf-8') as f:\n    lines = f.readlines()\nfor line in lines[1:]:\n    line = line.strip()\n    if not line:\n        continue\n    name, chinese, math_score = line.split(';')\n    total = int(chinese) + int(math_score)\n    print(f\"{name}:{total}\")\n",
    virtualFiles: {
      "scores.csv": "姓名;语文;数学\n张三;85;92\n李四;78;88\n王五;90;95\n"
    },
    testCases: [
      {
        name: "读取 scores.csv 计算总分",
        stdin: "",
        files: { "scores.csv": "姓名;语文;数学\n张三;85;92\n李四;78;88\n王五;90;95\n" },
        expectedStdout: "张三:177\n李四:166\n王五:185",
        checkMode: "exact"
      }
    ],
    explanation: "二维表格数据在文本文件中通过分隔符组织，读取后先 strip() 去除换行符再 split(';') 得到一维列表。"
  },

  // ================= 第8章 Python面向对象编程 =================
  {
    id: "ch8-short-01",
    chapter: 8,
    section: "8.1.1",
    type: "short",
    examCategory: "简答题",
    ability: "识记",
    difficulty: "易",
    source: "大纲样题",
    inSyllabus: true,
    prompt: "【大纲样题·简答题】请描述面向对象和面向过程的区别。",
    answer: "1. 组织方式不同：面向过程（POP）以功能/过程为中心，将求解问题分解为若干步骤并用函数依次实现，函数（算法）与数据保持相对独立；面向对象（OOP）以对象为中心，通过类与对象将数据和操作数据的函数（属性与方法）封装为一个有机整体。\n2. 代码复用与维护性不同：面向过程程序结构简单，适合解决规模较小、步骤固定的简单问题，但规模较大时代码复用率低、修改维护困难；面向对象通过封装、继承和多态，显著提高了代码复用性与可扩展性，更适合开发规模庞大、客体关系复杂的软件系统。",
    keyPoints: [
      "面向过程以功能/过程为中心，函数与数据分离",
      "面向对象以对象为中心，将数据(属性)和加工数据的方法封装在一起",
      "面向过程适合简单小规模问题，大型程序维护困难",
      "面向对象依托封装、继承、多态，易于复用、扩展与维护复杂系统"
    ],
    explanation: "大纲附录二、简答题原题！直接对照教材 8.1.1 节核心表述作答即可拿满分。"
  },
  {
    id: "ch8-short-02",
    chapter: 8,
    section: "8.3.3",
    type: "short",
    examCategory: "简答题",
    ability: "领会",
    difficulty: "难",
    source: "考纲重难点",
    inSyllabus: true,
    prompt: "【第8章大纲难点】请简述 Python 类中实例方法、类方法（@classmethod）和静态方法（@staticmethod）在定义与调用上的主要区别。",
    answer: "1. 实例方法：无需装饰器，第一个形参通常为 `self`（自动绑定当前实例）。一般通过实例对象调用，可访问当前实例属性和类成员。\n2. 类方法：使用 `@classmethod` 装饰器声明，第一个形参通常为 `cls`（自动绑定所属类）。可通过类或实例调用，但只能访问类属性/类成员，不能访问具体实例成员。\n3. 静态方法：使用 `@staticmethod` 装饰器声明，没有自动传入的 `self` 或 `cls` 参数。可通过类或实例调用，行为类似放在类命名空间中的普通函数，所有参数必须显式传递。",
    keyPoints: [
      "实例方法：首参self自动绑定实例，可访问实例与类成员",
      "类方法：@classmethod，首参cls自动绑定类，只能访问类成员不能访问实例成员",
      "静态方法：@staticmethod，无自动绑定首参，所有参数需显式传入"
    ],
    explanation: "大纲第八章明确指出“本章的难点：类方法；静态方法”，务必对比记忆装饰器、首参绑定机制及可访问范围。"
  },
  {
    id: "ch8-fill-01",
    chapter: 8,
    section: "8.1.2",
    type: "fill",
    examCategory: "填空与程序分析题",
    ability: "识记",
    difficulty: "易",
    source: "教材原题",
    inSyllabus: true,
    prompt: "面向对象程序设计的三要素（三大基本特征）是 ______、______ 和 ______；定义类时，若某成员以两个下划线开头但______两个下划线结尾，则该成员是私有成员。",
    answer: [
      { label: "要素1", accepted: ["封装"], display: "封装" },
      { label: "要素2", accepted: ["继承"], display: "继承" },
      { label: "要素3", accepted: ["多态"], display: "多态" },
      { label: "私有条件", accepted: ["不以"], display: "不以" }
    ],
    explanation: "面向对象三大特性为封装、继承、多态；双下划线开头且不以双下划线结尾的是私有成员（首尾均有双下划线如 __init__ 是公有的特殊方法）。"
  },
  {
    id: "ch8-fill-02",
    chapter: 8,
    section: "8.4.3",
    type: "fill",
    examCategory: "填空与程序分析题",
    ability: "识记",
    difficulty: "较易",
    source: "教材原题",
    inSyllabus: true,
    prompt: "一般使用 ______ 作为对象实例方法的第一个形参名称；无论什么类，构造方法的名称都为 ______；与运算符 `!=` 对应的特殊方法名为 ______，与运算符 `in` 对应的特殊方法名为 ______。",
    answer: [
      { label: "首参", accepted: ["self"], display: "self" },
      { label: "构造", accepted: ["__init__", "__init__()"], display: "__init__" },
      { label: "!=", accepted: ["__ne__", "__ne__()"], display: "__ne__" },
      { label: "in", accepted: ["__contains__", "__contains__()"], display: "__contains__" }
    ],
    explanation: "实例方法惯例第一形参为 self；构造方法固定为 __init__；表 8-1 及第8章习题明确考查 __ne__ 与 __contains__。"
  },
  {
    id: "ch8-judge-01",
    chapter: 8,
    section: "8.2.1",
    type: "judge",
    examCategory: "判断题",
    ability: "识记",
    difficulty: "易",
    source: "教材原题",
    inSyllabus: true,
    prompt: "Python 使用 Class 关键字来定义类。",
    options: ["正确", "错误"],
    answer: 1,
    explanation: "错误！Python 区分大小写，定义类的关键字必须为全小写 `class`。"
  },
  {
    id: "ch8-judge-02",
    chapter: 8,
    section: "8.4.3",
    type: "judge",
    examCategory: "判断题",
    ability: "识记",
    difficulty: "易",
    source: "教材原题",
    inSyllabus: true,
    prompt: "像 __init__、__add__ 这样的特殊方法也是一种私有成员。",
    options: ["正确", "错误"],
    answer: 1,
    explanation: "错误。教材 8.4.3 原文：以两个下划线开头并以两个下划线结尾的特殊方法是公有方法，不是私有成员。"
  },
  {
    id: "ch8-judge-03",
    chapter: 8,
    section: "8.2.1",
    type: "judge",
    examCategory: "判断题",
    ability: "领会",
    difficulty: "易",
    source: "教材原题",
    inSyllabus: true,
    prompt: "在 Python 中定义类时，必须显式指定父类。",
    options: ["正确", "错误"],
    answer: 1,
    explanation: "错误。如果不指定父类（如 `class Person:`），Python 3 会默认令其继承根类 `object`。"
  },
  {
    id: "ch8-mcq-01",
    chapter: 8,
    section: "8.3.2",
    type: "mcq",
    examCategory: "单项选择题",
    ability: "简单应用",
    difficulty: "较易",
    source: "考纲同步梳理",
    inSyllabus: true,
    prompt: "运行下面类属性与实例属性代码后的输出结果是（ ）。",
    code: "class Student:\n    school = 'GZ学院'\n    def __init__(self, name):\n        self.name = name\ns1 = Student('小明')\ns2 = Student('小红')\ns1.school = '新校区'\nprint(Student.school, s2.school)",
    options: [
      "A. 新校区 新校区",
      "B. GZ学院 新校区",
      "C. GZ学院 GZ学院",
      "D. 运行报错"
    ],
    answer: 2,
    explanation: "执行 s1.school = '新校区' 是在实例 s1 自身上新建了一个同名的实例属性，并未修改类属性 Student.school，所以 Student.school 和 s2.school 仍读取类属性 'GZ学院'。"
  },
  {
    id: "ch8-mcq-02",
    chapter: 8,
    section: "8.3.3",
    type: "mcq",
    examCategory: "单项选择题",
    ability: "领会",
    difficulty: "较难",
    source: "教材例8-7改编",
    inSyllabus: true,
    prompt: "下列关于类方法与静态方法的调用代码，能正确输出的是（ ）。",
    code: "class Root:\n    __total = 2\n    @classmethod\n    def show_total(cls):\n        print(cls.__total)\n    @staticmethod\n    def add(a, b):\n        print(a + b)",
    options: [
      "A. Root.show_total() 会报错因为未传 cls",
      "B. Root.add(3, 5) 输出 8，Root().show_total() 输出 2",
      "C. r = Root(); r.add(r, 3, 5) 自动绑定 r 后输出 8",
      "D. @classmethod 内部可以通过 self 访问实例属性"
    ],
    answer: 1,
    explanation: "类方法无论通过类名还是实例调用都会自动把类传入 cls；静态方法不自动传任何对象参数，Root.add(3, 5) 直接输出 8。"
  },
  {
    id: "ch8-mcq-03",
    chapter: 8,
    section: "8.4.3",
    type: "mcq",
    examCategory: "单项选择题",
    ability: "简单应用",
    difficulty: "较易",
    source: "教材例8-12改编",
    inSyllabus: true,
    prompt: "若希望支持两个自定义 Vector 对象相加 `v1 + v2`，应在 Vector 类中重载哪个特殊方法？（ ）",
    options: ["A. __plus__", "B. __sum__", "C. __add__", "D. __repr__"],
    answer: 2,
    explanation: "教材表 8-1：算术运算符 + 对应 __add__，- 对应 __sub__，* 对应 __mul__，/ 对应 __truediv__。"
  },
  {
    id: "ch8-code-01",
    chapter: 8,
    section: "8.2.2",
    type: "code",
    examCategory: "简单设计题",
    ability: "简单应用",
    difficulty: "较易",
    source: "教材原题",
    inSyllabus: true,
    prompt: "【教材第8章编程题第1题】设计一个球类 `Sphere`，包含构造方法接收半径 `r`，以及 `surface_area()` 返回表面积 ($4\\pi r^2$) 和 `volume()` 返回体积 ($\\frac{4}{3}\\pi r^3$)。要求：方法内不准输入输出，只返回数值（使用 math.pi）。输入半径并创建实例，按两位小数格式分别输出表面积和体积。",
    starterCode: "import math\n\nclass Sphere:\n    # 请完善 __init__, surface_area, volume\n    pass\n\nr = float(input())\ns = Sphere(r)\nprint(f\"球的表面积 = {s.surface_area():.2f}\")\nprint(f\"球的体积 = {s.volume():.2f}\")\n",
    referenceCode: "import math\n\nclass Sphere:\n    def __init__(self, r):\n        self.r = r\n    def surface_area(self):\n        return 4 * math.pi * (self.r ** 2)\n    def volume(self):\n        return 4 / 3 * math.pi * (self.r ** 3)\n\nr = float(input())\ns = Sphere(r)\nprint(f\"球的表面积 = {s.surface_area():.2f}\")\nprint(f\"球的体积 = {s.volume():.2f}\")\n",
    testCases: [
      { name: "半径 r = 5 (核对教材运行截图)", stdin: "5\n", expectedStdout: "球的表面积 = 314.16\n球的体积 = 523.60", checkMode: "exact" }
    ],
    explanation: "4 * pi * 25 ≈ 314.16，(4/3) * pi * 125 ≈ 523.60，与教材图例运行输出完全一致！"
  },
  {
    id: "ch8-code-02",
    chapter: 8,
    section: "8.4.3",
    type: "code",
    examCategory: "综合设计题",
    ability: "综合应用",
    difficulty: "较难",
    source: "教材原题",
    inSyllabus: true,
    prompt: "【教材第8章编程题第4题】完善二维向量类 `Vector(x, y)`，重载 `__repr__`（返回 `'vector(x,y)'`）、`__sub__`（实现两向量相减 `v1 - v2` 返回新 Vector）和 `__mul__`（实现二维叉乘 `(x1, y1) * (x2, y2) = x1 * y2 - x2 * y1` 返回数值）。读取四个整数 `x1 y1 x2 y2` 分别输出 `v1 - v2` 和 `v1 * v2`。",
    starterCode: "class Vector:\n    def __init__(self, x, y):\n        self.x = x\n        self.y = y\n    def __repr__(self):\n        return f\"vector({self.x},{self.y})\"\n    # 请重载 __sub__ 和 __mul__\n\nx1, y1, x2, y2 = map(int, input().split())\nv1 = Vector(x1, y1)\nv2 = Vector(x2, y2)\nprint(v1 - v2)\nprint(v1 * v2)\n",
    referenceCode: "class Vector:\n    def __init__(self, x, y):\n        self.x = x\n        self.y = y\n    def __repr__(self):\n        return f\"vector({self.x},{self.y})\"\n    def __sub__(self, other):\n        return Vector(self.x - other.x, self.y - other.y)\n    def __mul__(self, other):\n        return self.x * other.y - other.x * self.y\n\nx1, y1, x2, y2 = map(int, input().split())\nv1 = Vector(x1, y1)\nv2 = Vector(x2, y2)\nprint(v1 - v2)\nprint(v1 * v2)\n",
    testCases: [
      { name: "v1=(3,5), v2=(1,2)", stdin: "3 5 1 2\n", expectedStdout: "vector(2,3)\n1", checkMode: "exact" }
    ],
    explanation: "__sub__ 返回新构造的 Vector(3-1, 5-2)；__mul__ 按题设公式返回标量 3*2 - 1*5 = 1。"
  },

  // ================= 第9章 科学计算与可视化 =================
  {
    id: "ch9-fill-01",
    chapter: 9,
    section: "9.1.2",
    type: "fill",
    examCategory: "填空与程序分析题",
    ability: "简单应用",
    difficulty: "易",
    source: "教材原题",
    inSyllabus: true,
    prompt: "在 numpy 中，表达式 `np.ones((5, 4))` 生成的数组中元素个数（size）为 ______；表达式 `len(np.random.randint(1, 100, 10))` 的值为 ______；表达式 `np.random.randn(5).shape` 的值为 ______。",
    answer: [
      { label: "元素个数", accepted: ["20"], display: "20" },
      { label: "len", accepted: ["10"], display: "10" },
      { label: "shape", accepted: ["(5,)", "(5, )"], display: "(5,)" }
    ],
    explanation: "5×4 矩阵共 20 个元素；randint 第三个参数 10 指定一维长度为 10；一维数组 shape 为单元素元组 (5,)。"
  },
  {
    id: "ch9-fill-02",
    chapter: 9,
    section: "9.1.5",
    type: "fill",
    examCategory: "填空与程序分析题",
    ability: "领会",
    difficulty: "较难",
    source: "教材原题",
    inSyllabus: true,
    prompt: "执行 `x = np.arange(1, 10); x.resize(3, 3)` 后：\n① `x.sum()` 的值是 ______；\n② `list(x.sum(axis=0))` 的值是 ______；\n③ `list(x.sum(axis=1))` 的值是 ______。",
    answer: [
      { label: "① sum()", accepted: ["45"], display: "45" },
      { label: "② axis=0", accepted: ["[12, 15, 18]", "[12,15,18]"], display: "[12, 15, 18]" },
      { label: "③ axis=1", accepted: ["[6, 15, 24]", "[6,15,24]"], display: "[6, 15, 24]" }
    ],
    explanation: "3×3 数组三行分别为 [1,2,3], [4,5,6], [7,8,9]：全部之和为 45；axis=0 按列纵向求和得 [12, 15, 18]；axis=1 按行横向求和得 [6, 15, 24]。"
  },
  {
    id: "ch9-fill-03",
    chapter: 9,
    section: "9.1.4",
    type: "fill",
    examCategory: "填空与程序分析题",
    ability: "简单应用",
    difficulty: "较易",
    source: "教材原题",
    inSyllabus: true,
    prompt: "执行 `x = np.array([4, 2, 7, 3, 5])` 后：\n① `list(x < 5)` 的值为 ______；\n② `list(x[x < 5])` 的值为 ______；\n③ 若 `x1` 和 `y1` 是两个等长的一维数组，则与 `x1.dot(y1)` 等价的运算表达式是 ______（提示：结合数组乘法与求和）。",
    answer: [
      { label: "① 布尔数组", accepted: ["[True, True, False, True, False]", "[True,True,False,True,False]"], display: "[True, True, False, True, False]" },
      { label: "② 布尔筛选", accepted: ["[4, 2, 3]", "[4,2,3]"], display: "[4, 2, 3]" },
      { label: "③ 内积等价", accepted: ["sum(x1*y1)", "(x1*y1).sum()", "np.sum(x1*y1)", "sum(x*y)", "(x*y).sum()"], display: "(x1 * y1).sum() 或 np.sum(x1 * y1)" }
    ],
    explanation: "比较运算对数组逐元素生成布尔掩码 [True, True, False, True, False]；作为索引即提取对应 True 位置元素 [4, 2, 3]；一维向量点积 dot 等于逐元素相乘后再求和。"
  },
  {
    id: "ch9-fill-04",
    chapter: 9,
    section: "9.2.2",
    type: "fill",
    examCategory: "填空与程序分析题",
    ability: "简单应用",
    difficulty: "易",
    source: "教材原题",
    inSyllabus: true,
    prompt: "pandas 的 DataFrame 数据有两种访问器：一种是标签访问器，属性名为 ______；另一种是整型下标访问器，属性名为 ______；pyplot 中 `plt.subplot(2, 3, 4)` 可以简写为 ______。",
    answer: [
      { label: "标签访问器", accepted: ["loc"], display: "loc" },
      { label: "下标访问器", accepted: ["iloc"], display: "iloc" },
      { label: "subplot简写", accepted: ["plt.subplot(234)", "subplot(234)"], display: "plt.subplot(234)" }
    ],
    explanation: "df.loc 按行/列标签索引，df.iloc 按整数位置索引；当行数、列数、区域编号均小于10时，plt.subplot(2, 3, 4) 可去掉逗号简写为 plt.subplot(234)。"
  },
  {
    id: "ch9-mcq-01",
    chapter: 9,
    section: "9.1.1",
    type: "mcq",
    examCategory: "单项选择题",
    ability: "识记",
    difficulty: "易",
    source: "考纲同步梳理",
    inSyllabus: true,
    prompt: "在 numpy 中，用于查询 ndarray 数组维数（秩）的属性和元素总数的属性分别是（ ）。",
    options: [
      "A. shape 和 len",
      "B. ndim 和 size",
      "C. dtype 和 shape",
      "D. size 和 ndim"
    ],
    answer: 1,
    explanation: "ndarray 常用属性：ndim 表示维度（轴数），shape 表示各维长度的元组，size 表示元素总个数，dtype 表示元素数据类型。"
  },
  {
    id: "ch9-mcq-02",
    chapter: 9,
    section: "9.1.4",
    type: "mcq",
    examCategory: "单项选择题",
    ability: "领会",
    difficulty: "较易",
    source: "教材第9章习题第6题勘误版",
    inSyllabus: true,
    prompt: "执行下列 numpy 广播运算后，输出结果依次是（ ）。（注：原教材此处曾误印为 z[1,5]，3×3数组第1轴有效索引为0~2，此处考察正确的广播及条件索引）",
    code: "import numpy as np\nx = np.array([1, 2, 3])\ny = np.array([[4], [5], [6]])\nz = x * y\nprint(z[1, 2])\nprint(list(z[np.where(z < 10)]))",
    options: [
      "A. 10 和 [4, 8, 5, 6]",
      "B. 15 和 [4, 8, 5, 6]",
      "C. 12 和 [4, 5, 6, 8]",
      "D. 广播维度不匹配报错"
    ],
    answer: 1,
    explanation: "形状 (3,) 与 (3,1) 广播为 (3,3)：[[4,8,12], [5,10,15], [6,12,18]]。第1行第2列 z[1,2]=15；np.where(z<10) 返回满足条件的行列坐标元组，索引 z 得一维结果 [4, 8, 5, 6]。"
  },
  {
    id: "ch9-mcq-03",
    chapter: 9,
    section: "9.2.2",
    type: "mcq",
    examCategory: "单项选择题",
    ability: "简单应用",
    difficulty: "较易",
    source: "教材第9章思考题第1题改编",
    inSyllabus: true,
    prompt: "在 pandas 中，对于 Series 对象 `se` 可直接用 `se[1]` 访问第2个元素，但对于默认整数行索引的 DataFrame 对象 `df`，直接写 `df[1]` 会报错的原因是（ ）。",
    options: [
      "A. DataFrame 不能使用中括号 [] 进行索引",
      "B. `df[name]` 默认按列标签索引而非行标签，访问行必须使用 `df.loc[1]` 或 `df.iloc[1]`",
      "C. DataFrame 只支持字符串索引不支持数字",
      "D. 必须先调用 sort_index() 才能访问"
    ],
    answer: 1,
    explanation: "教材思考题第1题核心考点！DataFrame 直接使用方括号 df[k]（非切片）时是按列标签访问列，若列标签里没有 1 则报 KeyError；访问行应使用 df.loc[行标签] 或 df.iloc[行下标]。"
  },
  {
    id: "ch9-mcq-04",
    chapter: 9,
    section: "9.2.2",
    type: "mcq",
    examCategory: "单项选择题",
    ability: "领会",
    difficulty: "较易",
    source: "考纲同步梳理",
    inSyllabus: true,
    prompt: "在 pandas 中，要将 DataFrame 对象 `df` 按照 `'语文'` 列成绩从高到低降序排列，应调用（ ）。",
    options: [
      "A. df.sort_index(by='语文', ascending=False)",
      "B. df.sort_values(by='语文', ascending=False)",
      "C. df.sort_values(by='语文', ascending=True)",
      "D. df.describe(by='语文')"
    ],
    answer: 1,
    explanation: "教材 9.2.2 节：sort_index() 按行或列标签排序；sort_values(by=..., ascending=False) 按指定列的值降序排序（ascending 默认 True 为升序）。"
  },
  {
    id: "ch9-mcq-05",
    chapter: 9,
    section: "9.3.2",
    type: "mcq",
    examCategory: "单项选择题",
    ability: "领会",
    difficulty: "易",
    source: "考纲同步梳理",
    inSyllabus: true,
    prompt: "在 matplotlib.pyplot 中，绘制折线图、柱形图、散点图分别使用的函数是（ ）。",
    options: [
      "A. line()、column()、dot()",
      "B. plot()、bar()、scatter()",
      "C. draw()、hist()、point()",
      "D. figure()、subplot()、show()"
    ],
    answer: 1,
    explanation: "对应考纲第九章（三）：pyplot 绘制折线图用 plt.plot()，柱形图用 plt.bar()，散点图用 plt.scatter()。"
  },
  {
    id: "ch9-short-01",
    chapter: 9,
    section: "9.3.1",
    type: "short",
    examCategory: "简答题",
    ability: "识记",
    difficulty: "易",
    source: "考纲同步梳理",
    inSyllabus: true,
    prompt: "【第九章识记要点】简述使用 matplotlib.pyplot 制作可视化图形的 6 个基本步骤。",
    answer: "根据教材 9.3.1 节，使用 pyplot 绘图遵循以下 6 个基本步骤：\n（1）准备数据；\n（2）创建图形窗口（plt.figure()）；\n（3）在图形窗口中创建绘图区域（plt.subplot()）；\n（4）根据数据在绘图区域中绘制所需图形（如 plot/bar/scatter）；\n（5）添加或修改坐标轴标签、刻度、标题、图例等图形元素（title/xlabel/ylabel/legend）；\n（6）显示绘图结果（plt.show()）。",
    keyPoints: [
      "准备数据",
      "创建图形窗口 plt.figure()",
      "创建绘图区域 plt.subplot()",
      "调用 plot/bar/scatter 绘制图形",
      "设置标题、坐标轴标签、图例等元素",
      "调用 plt.show() 显示图形"
    ],
    explanation: "对应考纲第九章（三）识记要求：图像制作过程步骤（教材 9.3.1 节）。"
  },
  {
    id: "ch9-code-01",
    chapter: 9,
    section: "9.1.4",
    type: "code",
    examCategory: "简单设计题",
    ability: "简单应用",
    difficulty: "较易",
    source: "教材第9章9.1同步实训",
    inSyllabus: true,
    prompt: "使用 numpy 创建一个包含 1~12 共 12 个整数的一维数组，将其重塑（reshape）为 3 行 4 列的二维数组 `a`，依次输出：\n第1行：每列之和的一维列表；\n第2行：数组中所有偶数的平均值（保留1位小数）。",
    starterCode: "import numpy as np\n\na = np.arange(1, 13).reshape(3, 4)\n# 1. 输出每列之和转换后的列表\n# 2. 布尔索引筛选偶数并计算平均值保留1位小数\n",
    referenceCode: "import numpy as np\n\na = np.arange(1, 13).reshape(3, 4)\nprint(a.sum(axis=0).tolist())\nevens = a[a % 2 == 0]\nprint(f\"{evens.mean():.1f}\")\n",
    testCases: [
      { name: "1~12 构成 3x4 矩阵统计", stdin: "", expectedStdout: "[15, 18, 21, 24]\n7.0", checkMode: "exact" }
    ],
    explanation: "第1~3行为 [1,2,3,4], [5,6,7,8], [9,10,11,12]：axis=0 每列相加得 [15, 18, 21, 24]；偶数 2,4,6,8,10,12 的平均值为 7.0。"
  },
  {
    id: "ch8-code-03",
    chapter: 8,
    section: "8.4.1",
    type: "code",
    examCategory: "综合设计题",
    ability: "综合应用",
    difficulty: "较难",
    source: "教材第8章编程题第5题",
    inSyllabus: true,
    prompt: "【教材第8章编程题第5题】设计汽车基类 `Vehicle(wheels, weight)`，包含 `display()` 输出 `车轮:{wheels},车重:{weight}`；派生子类 `Bus(wheels, weight, passengers)` 重写 `display()` 输出 `客车 车轮:{wheels},车重:{weight},载客:{passengers}`；派生子类 `Truck(wheels, weight, payload)` 重写 `display()` 输出 `货车 车轮:{wheels},车重:{weight},载重:{payload}`（要求使用 `super().__init__()`）。读取输入创建 Bus 和 Truck 并调用各自 display()。",
    starterCode: "class Vehicle:\n    def __init__(self, wheels, weight):\n        self.wheels = wheels\n        self.weight = weight\n    def display(self):\n        print(f\"车轮:{self.wheels},车重:{self.weight}\")\n\nclass Bus(Vehicle):\n    # 请用 super() 初始化并重写 display()\n    pass\n\nclass Truck(Vehicle):\n    # 请用 super() 初始化并重写 display()\n    pass\n\nb_w, b_m, b_p = map(int, input().split())\nt_w, t_m, t_l = map(int, input().split())\nBus(b_w, b_m, b_p).display()\nTruck(t_w, t_m, t_l).display()\n",
    referenceCode: "class Vehicle:\n    def __init__(self, wheels, weight):\n        self.wheels = wheels\n        self.weight = weight\n    def display(self):\n        print(f\"车轮:{self.wheels},车重:{self.weight}\")\n\nclass Bus(Vehicle):\n    def __init__(self, wheels, weight, passengers):\n        super().__init__(wheels, weight)\n        self.passengers = passengers\n    def display(self):\n        print(f\"客车 车轮:{self.wheels},车重:{self.weight},载客:{self.passengers}\")\n\nclass Truck(Vehicle):\n    def __init__(self, wheels, weight, payload):\n        super().__init__(wheels, weight)\n        self.payload = payload\n    def display(self):\n        print(f\"货车 车轮:{self.wheels},车重:{self.weight},载重:{self.payload}\")\n\nb_w, b_m, b_p = map(int, input().split())\nt_w, t_m, t_l = map(int, input().split())\nBus(b_w, b_m, b_p).display()\nTruck(t_w, t_m, t_l).display()\n",
    testCases: [
      { name: "Bus(4,3000,40) 与 Truck(6,8000,15)", stdin: "4 3000 40\n6 8000 15\n", expectedStdout: "客车 车轮:4,车重:3000,载客:40\n货车 车轮:6,车重:8000,载重:15", checkMode: "exact" }
    ],
    explanation: "面向对象的继承与多态：子类通过 `super().__init__(wheels, weight)` 复用基类初始化逻辑并拓展专有属性，重写同名方法 `display()` 实现多态输出。"
  }
);
