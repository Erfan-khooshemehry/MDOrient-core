<style>
/* ==========================================
   BiDiMD — Hybrid CSS + Unicode Test
   ========================================== */

/* Automatic direction for text blocks */
:is(
  p, h1, h2, h3, h4, h5, h6,
  li, blockquote, th, td, dd, dt
) {
  unicode-bidi: plaintext;
  text-align: start;
}

/* Inline code */
:not(pre) > code {
  direction: ltr !important;
  unicode-bidi: isolate !important;
}

/* Fenced code blocks */
pre,
pre code {
  direction: ltr !important;
  text-align: left !important;
}

/* Inline LaTeX — KaTeX / MathJax */
.katex,
.katex-html,
mjx-container,
.MathJax {
  direction: ltr !important;
  unicode-bidi: isolate !important;
}

/* Display LaTeX */
.katex-display,
mjx-container[display="true"] {
  direction: ltr !important;
  unicode-bidi: isolate !important;
  text-align: center;
}

/* Mermaid diagrams */
.mermaid {
  direction: ltr !important;
  unicode-bidi: isolate !important;
  text-align: center;
}
</style>

# تست ⁦BiDiMD⁩ برای راست چین - چپ چین 
این فایل برای تست موتور ⁦BiDiMD⁩ میباشد
برای دیدن نتیجه به فایل `output.md` مراجعه کنید.

# BiDiMD — Comprehensive Markdown Test

این فایل برای تست موتور ⁦BiDiMD⁩ طراحی شده است.

This document tests RTL and LTR behavior.

---

## 1. Basic RTL / LTR

این یک پاراگراف کاملاً فارسی است.

This is a completely English paragraph.

در زبان ⁦C++⁩ از قابلیت‌های ⁦Modern C++⁩ استفاده می‌کنیم.

Python is a popular language برای پردازش داده‌ها.

من از ⁦JavaScript⁩ و ⁦TypeScript⁩ و ⁦C#⁩ استفاده می‌کنم.

English فارسی English فارسی English.

فارسی ⁦English⁩ فارسی ⁦English⁩ فارسی.

123456789

سلام 123 دنیا 456 تست.

Hello 123 جهان 456 test.

---

## 2. Mixed Direction and Punctuation

این یک تست ⁦(English text)⁩ در پرانتز است.

This is a test (متن فارسی) inside parentheses.

در زبان‌های ⁦C++, C#, F#⁩ و ⁦Objective-C⁩ کدنویسی می‌کنیم.

فرمول ⁦α + β = γ⁩ را بررسی کنید.

نتیجه در فایل ⁦config.json⁩ ذخیره می‌شود.

آدرس فایل ⁦C:\Users\Test\Documents\file.md⁩ است.

Run `npm install` and then `npm test`.

نسخه‌های ⁦Node.js 22.x⁩ و ⁦Python⁩ 3.13 را مقایسه کنید.

قیمت محصول $100 است، اما این متن LaTeX نیست: \$100.

پرسش: آیا ⁦React.js⁩ بهتر از ⁦Vue.js⁩ است؟

What happens when فارسی appears inside quotes?

او گفت: "⁦Hello World⁩!" و بعد رفت.

متن فارسی ⁦[English]⁩ متن فارسی.

English [فارسی] English.

---

## 3. Unicode and Grapheme Clusters

فارسی، العربية، עברית، ⁦English، Русский، Ελληνικά⁩.

𞤀 ⁦Adlam script example⁩.

𐐀 Deseret script example.

یک کلمه با نیم‌فاصله: می‌توانیم، برنامه‌نویسی.

Combining characters: café and café.

Emoji examples: 😀 😎 🚀 ❤️ 👍🏽 👨‍👩‍👧‍👦.

این تست شامل ⁦Emoji⁩ 👨‍💻 داخل جملهٔ فارسی است.

English 👩‍🔬 متن فارسی 👨‍🚀 English.

---

## 4. Headings

# Heading فارسی و English

## آموزش ⁦Modern C++⁩

### Using Python برای یادگیری ماشین

#### RTL/LTR Mixed Heading

##### عنوان فارسی ⁦C⁩++20

###### Final Heading تست

عنوان فارسی با ⁦English⁩
=========================

زیرعنوان با ⁦Python⁩
-----------------

---

## 5. Emphasis and Formatting

این متن شامل **⁦Bold English Text⁩** است.

This paragraph includes **متن فارسی ضخیم** inside English.

استفاده از *⁦Italic Text⁩* در جملهٔ فارسی.

**فارسی و ⁦English⁩ داخل یک ⁦Bold Span⁩**

متن ~~حذف‌شده با ⁦English⁩~~ در همین خط.

ترکیب ***⁦Bold Italic English⁩*** در فارسی.

متن فارسی **شروع ⁦Bold⁩ با ⁦English⁩ و پایان فارسی** ادامه.

This is **English with فارسی inside** formatting.

---

## 6. Inline Code

در ⁦C++⁩ از `std::vector<int>` استفاده می‌کنیم.

Use `print("سلام دنیا")` in Python.

در جاوااسکریپت دستور `console.log("Hello")` را اجرا کنید.

`English code` در ابتدای پاراگراف فارسی.

متن فارسی `code` ادامهٔ فارسی.

This is English with `کد فارسی` inside.

در ⁦C⁩++20 مفهوم `std::integral` معرفی شده است.

نام تابع ``print(`Hello`)`` داخل متن فارسی است.

دو قطعه کد کنار هم: `foo()` و `bar()`.

---

## 7. Fenced Code Blocks

### JavaScript

```javascript
function greet(name) {
    console.log(`سلام ${name}`);
}

const message = "English متن فارسی";
greet("BiDiMD");
```

### Python

```python
def hello():
    print("سلام دنیا")
    print("Hello World")

hello()
```

### C++

```cpp
#include <iostream>
#include <string>

int main() {
    std::string text = "سلام C++";
    std::cout << text << '\n';
    return 0;
}
```

### Plain Text

```text
این متن فارسی داخل Code Fence است.
English text inside the same fence.
$E=mc^2$
<div>HTML داخل کد</div>
```

### Nested Backticks

````markdown
```javascript
console.log("فارسی English");
```
````

---

## 8. Lists

### Unordered

- مورد اول فارسی
- Second English item
- مورد سوم با ⁦Python⁩ و ⁦C++⁩
- Mixed فارسی English Mixed
  - زیرمجموعهٔ فارسی
  - Nested English item
    - سطح سوم با ⁦JavaScript⁩

### Ordered

1. مرحلهٔ اول: نصب ⁦Node.js⁩
2. مرحلهٔ دوم: اجرای `npm install`
3. مرحلهٔ سوم: اجرای ⁦Tests⁩
4. Final step: بررسی خروجی

### Task Lists

- [x] تکمیل معماری ⁦Core⁩
- [x] Review implementation plan
- [ ] تست ⁦Unicode Mode⁩
- [ ] Test Advanced Mode
- [ ] بررسی ⁦LaTeX⁩ و ⁦Mermaid⁩

---

## 9. Blockquotes

> این یک نقل‌قول فارسی است که شامل ⁦English text⁩ می‌شود.

> This is an English quote containing متن فارسی.

> ### عنوان داخل ⁦Blockquote⁩
>
> در این بخش از ⁦C++⁩ و ⁦Python⁩ صحبت می‌کنیم.
>
> - First item
> - دومین مورد فارسی
>
> متن نهایی با ⁦JavaScript⁩.

---

## 10. Links and References

برای مطالعه به [⁦GitHub⁩](https://github.com) مراجعه کنید.

Read the [مستندات فارسی](https://example.com/docs).

[English Link](https://example.com/path?lang=en&mode=rtl) داخل متن فارسی.

This is a [Persian Link Label متن فارسی](https://example.org).

آدرس مستقیم: https://github.com

Angle autolink: <https://example.com/docs>

Email autolink: <test@example.com>

GFM autolink: www.example.com

مستندات در [صفحهٔ راهنما][docs] موجود است.

This is a [full reference link][reference].

This is a [shortcut reference].

This is a [collapsed reference][].

[docs]: https://example.com/docs "Documentation"
[reference]: https://example.org/reference "Reference"
[shortcut reference]: https://example.com/shortcut
[collapsed reference]: https://example.com/collapsed

---

## 11. Images

تصویر نمونه:

![BiDiMD Logo متن فارسی](https://example.com/logo.png)

تصویر با عنوان انگلیسی:

![English Alternative Text](https://example.com/image.png "Image title")

---

## 12. GFM Tables

| زبان | Language | توضیحات |
|:---|:---:|---:|
| فارسی | Persian | متن راست‌به‌چپ |
| انگلیسی | English | Left-to-right content |
| سی‌پلاس‌پلاس | C++ | Modern C++20 |
| پایتون | Python | یادگیری ⁦Machine Learning⁩ |
| جاوااسکریپت | JavaScript | Frontend Development |

### Mixed Direction Table

| Name | توضیح فارسی | Code |
|---|---|---|
| C++ | زبان برنامه‌نویسی سریع | `std::vector<int>` |
| Python | زبان محبوب ⁦ML⁩ | `print("Hello")` |
| Rust | مدیریت حافظه | `fn main()` |

---

## 13. Inline LaTeX

فرمول انرژی $E=mc^2$ است.

فرمول مساحت دایره \(A=\pi r^2\) است.

در فیزیک از $F=ma$ استفاده می‌کنیم.

The equation $E=mc^2$ is very famous.

مقدار \(\alpha+\beta=\gamma\) را محاسبه کنید.

فرمول اول $x+y$ و فرمول دوم $a+b$ است.

دو فرمول مجاور: $x$ $y$ در یک جمله.

English before \(x^2+y^2\) و فارسی بعد آن.

---

## 14. Display LaTeX

فرمول گاوسی:

$$
\int_{-\infty}^{\infty} e^{-x^2}\,dx=\sqrt{\pi}
$$

فرمول انرژی:

\[
E=mc^2
\]

مجموع سری:

$$
\sum_{n=1}^{\infty}\frac{1}{2^n}=1
$$

ماتریس:

\[
A=
\begin{pmatrix}
1 & 2\\
3 & 4
\end{pmatrix}
\]

Same-line display math:

$$E=mc^2$$

---

## 15. Mermaid Diagrams

```mermaid
flowchart TD
    A[شروع Start] --> B{آیا معتبر است؟}
    B -->|Yes| C[Process Markdown]
    B -->|No| D[Return Error]
    C --> E[پایان End]
```

```mermaid
sequenceDiagram
    participant U as User
    participant C as BiDiMD Core
    U->>C: Transform Markdown
    C-->>U: Result + Diagnostics
```

### Non-Mermaid Fence

```mermaid-example
flowchart LR
    A --> B
```

---

## 16. Raw HTML

متن فارسی قبل از ⁦HTML⁩.

<div dir="rtl">
    این متن فارسی داخل HTML است.
    <span dir="ltr">English content</span>
    متن فارسی بعد از Span.
</div>

متن فارسی بعد از ⁦HTML⁩.

<p lang="en">English paragraph in raw HTML.</p>

<span title="English > فارسی">متن فارسی با English</span>

<br>

<!-- This HTML comment contains فارسی and English -->

---

## 17. CSS Preservation

<style>
.custom-test {
    direction: rtl;
    text-align: right;
    font-family: sans-serif;
}

.english-box {
    direction: ltr;
    unicode-bidi: isolate;
}
</style>

متن فارسی بعد از ⁦CSS⁩.

---

## 18. HTML Entities and Escaping

متن شامل &amp; و &lt; و &gt; است.

English &copy; فارسی &mdash; English.

Escaped Markdown: \*not italic\*

Escaped brackets: \[not a link\]

Escaped dollar: \$50

Escaped HTML: \&lt;div&gt;

---

## 19. Footnotes

این یک توضیح فارسی است.[^persian]

This is an English explanation.[^english]

[^persian]: این ⁦Footnote⁩ فارسی شامل ⁦English terminology⁩ است.

[^english]: English footnote containing متن فارسی.

---

## 20. Complex Nested Structures

> ### آموزش ⁦C++⁩ و ⁦Python⁩
>
> این بخش شامل **⁦Bold English⁩** و `inline code` است.
>
> 1. First step: نصب Compiler
> 2. Second step: اجرای Program
>    - Nested فارسی English
>    - استفاده از `std::cout`
>
> فرمول ⁦inline⁩ برابر $x^2+y^2$ است.

---

## 21. Edge Punctuation

شروع با ⁦English⁩ و پایان فارسی.

شروع با فارسی و پایان ⁦English⁩.

(English) در متن فارسی.

[English] داخل متن فارسی.

{English} داخل متن فارسی.

"English" داخل متن فارسی.

'English' داخل متن فارسی.

فارسی: ⁦English⁩!

فارسی؛ ⁦English⁩؟

فارسی — ⁦English⁩ — فارسی.

فارسی / ⁦English⁩ / فارسی.

Version 1.2.3 در سیستم ثبت شده است.

---

## 22. Repeated Transformations

این پاراگراف برای بررسی ⁦Idempotence⁩ نوشته شده است.

در ⁦C++⁩ از `std::string` استفاده می‌کنیم.

The result should remain stable پس از اجرای مجدد.

---

## 23. Empty and Neutral Lines

123456

😀😀😀

...

---

## 24. Final Mixed Paragraph

در پروژهٔ ⁦BiDiMD⁩ از ⁦JavaScript ES Modules⁩، کتابخانهٔ ⁦Remark⁩ و الگوریتم ⁦Unicode Bidirectional Algorithm⁩ استفاده می‌کنیم. هدف این است که متنی مانند `std::vector<int>`، فرمول $E=mc^2$، لینک [⁦GitHub⁩](https://github.com)، نمودار ⁦Mermaid⁩ و عبارت‌های ⁦English⁩ به‌درستی در کنار متن فارسی نمایش داده شوند.

This final paragraph contains متن فارسی, C++, Python, $\alpha+\beta$, and `console.log("Hello")` to test mixed-direction rendering.

---

# End of BiDiMD Test


# primary test 

# آزمایش جامع ⁦RTL⁩ و ⁦LTR⁩

## 1. Persian Paragraph

این یک پاراگراف کاملاً فارسی است که باید از راست به چپ نمایش داده شود.

## 2. English Paragraph

This is a completely English paragraph. It should be displayed from left to right.

## 3. Mixed Languages

در زبان ⁦C⁩++20 می‌توانیم از قابلیت‌های ⁦Modern C++⁩ استفاده کنیم.

The VS Code editor supports multiple languages, including فارسی and العربية.

برای اجرای برنامه باید دستور ⁦npm install⁩ را در ⁦Terminal⁩ وارد کنید.

## 4. Inline Code

در ⁦C++⁩ از `std::vector<int>` استفاده می‌کنیم.

تابع `std::cout << "Hello";` یک خروجی چاپ می‌کند.

برای نصب پکیج دستور `npm install remark-gfm` را اجرا کنید.

## 5. Inline LaTeX

معادلهٔ انرژی $E=mc^2$ را در نظر بگیرید.

فرمول $\frac{a+b}{c+d}$ باید به‌درستی نمایش داده شود.

مجموع اعداد $\sum_{i=1}^{n} i$ را محاسبه کنید.

طبق رابطهٔ $f(x)=\frac{x^2+1}{x-1}$ مقدار تابع مشخص می‌شود.

## 6. Display LaTeX

فرمول انتگرال گاوسی:

$$
\int_{-\infty}^{\infty} e^{-x^2}\,dx
=\sqrt{\pi}
$$

## 7. Lists

- این یک آیتم فارسی است.
- This is an English item.
- نصب ⁦Python⁩ و اجرای `python main.py`
- بررسی فرمول $a^2+b^2=c^2$

## 8. GFM Table

| زبان برنامه‌نویسی | Description | وضعیت |
|---|---|---|
| Python | High-level language | فعال |
| C++ | Systems programming | فعال |
| JavaScript | Web development | فعال |

## 9. Blockquote

> این یک نقل‌قول فارسی است که در آن از ⁦Visual Studio Code⁩ استفاده شده است.

> This is an English quote containing متن فارسی.

## 10. Code Block

```cpp
#include <iostream>
#include <vector>

int main() {
    std::vector<int> numbers = {1, 2, 3};
    std::cout << "Hello World!\n";
    return 0;
}
```

## 11. Mermaid Diagram

```mermaid
flowchart TD
    A[Start] --> B{Check Direction}
    B -->|Persian| C[RTL]
    B -->|English| D[LTR]
    C --> E[Finish]
    D --> E
```

## 12. HTML

<div dir="rtl">
این یک بخش HTML فارسی است که عبارت English Text در آن وجود دارد.
</div>

<div dir="ltr">
This is an English HTML section with متن فارسی.
</div>

## 13. Complex Mixed Text

در نسخهٔ ⁦C⁩++20، تابع `std::format("Value: {}", 42)` خروجی را قالب‌بندی می‌کند و طبق رابطهٔ $f(x)=x^2+2x+1$ می‌توان مقدار تابع را محاسبه کرد.

The function `std::vector<int>::push_back()` adds an element, while تابع `std::sort()` مرتب‌سازی را انجام می‌دهد.