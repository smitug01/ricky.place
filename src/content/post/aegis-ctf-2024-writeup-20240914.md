---
title: "Aegis CTF 2024 Writeup"
description: "Writeups for two Aegis CTF 2024 challenges: JSFBOX, a symbols-only JavaScript eval escape, and Eazy Jail, a two-stage Python and JavaScript jail."
publishDate: "14 Sep 2024"
tags: ["aegis", "ctf", "writeup"]
draft: false
---

### WEB - 1. JSFBOX

The challenge provides a web page that only accepts symbols as input, along with its source code. The goal is to make the server reveal the flag.

#### Challenge

```
const express = require('express');
const app = express();
const fs = require('fs');
const fa = fs.readFileSync('/flag', 'utf-8');
const port = 1024;

app.use(express.text());

app.use("/", express.static("static"));

app.post("/escape", (req, res) => {
    body = req.body;
    let validationResult = validateString(body);

    if (validationResult !== "String is valid.") {
        return res.send(validationResult);
    }

    console.log(body);

    let result;
    try {
        result = eval(body).toString();
    } catch (e) {
        return res.send("Something went wrong with your code.");
    }

    try {
        if (String (eval(result)) === fa) {
            return res.send("WOW! How did you know the flag?");
        }
    } catch (e) {}

    return res.send("Good job! Try harder.");
});

app.listen(port, () => {
    console.log(`App running on http://localhost:${port}`);
});

function validateString(input) {
    if (!/^[^\w=]+$/.test(input)) {
        return "ERROR: Input must only contain symbols.";
    }

    const charCount = {};
    for (let char of input) {
        charCount[char] = (charCount[char] || 0) + 1;
    }

    const sortedSymbols = Object.keys(charCount).sort((a, b) => charCount[b] - charCount[a]);

    if (sortedSymbols.length > 2**4) {
        return "ERROR: More than 8 different symbols used.";
    }

    for (let i = 0; i < sortedSymbols.length; i++) {
        const maxAllowed = 2**7 - i;
        if (charCount[sortedSymbols[i]] > maxAllowed) {
            return `ERROR: Symbol '${sortedSymbols[i]}' appeared ${charCount[sortedSymbols[i]]} times, which exceeds the limit of ${maxAllowed}.`;
        }
    }

    return "String is valid.";
}

```

#### Solution

The server runs `eval()` twice: once on our input, and again on the string that the first `eval()` returns. That means the input only needs to evaluate to the string `res.send(fa)`. The second `eval()` then runs it and sends us the flag.

Since the input may contain only symbols, JSFuck comes to mind first. The stock JSFuck generator uses more distinct symbols than the limits allow, though, so I had to adapt its output and take advantage of the fairly loose regex (it only rejects word characters and `=`).

```
(!![]+[])[+!+[]] + // r
(!![]+[])[!+[]+!+[]+!+[]] + // e
(![]+[])[+!+[]+!+[]+!+[]] + // s
"." + // .
(![]+[])[+!+[]+!+[]+!+[]] + // s
(!![]+[])[!+[]+!+[]+!+[]] + // e
([][[]]+[])[+!+[]] + // n
([][[]]+[])[!+[]+!+[]] + // d
"(" + // (
((![]+[])[+[]]+(![]+[])[+!+[]]) + // fa
")" // )
```

### MISC - 1. Eazy Jail

The challenge has two stages: one in Python and one in JavaScript.

In Stage 1, the input is evaluated as `int(input)`, and we have to produce `2` using inputs of length 1, 3, 4, 6, 7, 8, 10, and 11.

In Stage 2, the same input must make `Number(input)` equal `1024` and `safeEval(input)` equal `532`.

#### Challenge

```
import os

def validate_and_execute(user_input, expected_length):
    EXPECTED_RESULT = 2
    allowed_characters = set('abcdefg123456{}"')

    if len(user_input) != expected_length:
        print(f"Invalid input length. Your input must be exactly {expected_length} characters long.")
        return False

    if set(user_input).difference(allowed_characters):
        print("Invalid input. Only a,b,c,d,e,f,g,1,2,3,4,5,{,} certain characters are allowed.")
        return False

    expression = f"int({user_input})"
    result = eval(expression, {'__builtins__': None}, {'int': int})
    try:
        if  result != EXPECTED_RESULT:
            print(f"Error.")
            return False
        else:
            return True
    except Exception:
        print(f"Error.")
        return False

levels = [1, 3, 4, 6, 7, 8, 10, 11]

def start_game():
    logo="""
░█████╗░███████╗░██████╗░██╗░██████╗ Eazy Jail For Beginner
██╔══██╗██╔════╝██╔════╝░██║██╔════╝
███████║█████╗░░██║░░██╗░██║╚█████╗░
██╔══██║██╔══╝░░██║░░╚██╗██║░╚═══██╗
██║░░██║███████╗╚██████╔╝██║██████╔╝
╚═╝░░╚═╝╚══════╝░╚═════╝░╚═╝╚═════╝░ STAGE 1"""
    print(logo)
    print("Your task is to enter a string that, when used in a command like 'int(YOUR_INPUT)', results in the number 2.")
    print("Each level requires a different input length. If you succeed through all levels, you will reach the next stage!")
    for level in levels:
        print(f"\nLevel {levels.index(level) + 1} of {len(levels)}: Enter a payload exactly {level} characters long.")
        while True:
            user_input = input("Enter a payload: ")
            if validate_and_execute(user_input, level):
                print(f"Congratulations on passing level {levels.index(level) + 1}!")
                if level == 11:
                    os.system('clear')
                    os.system('node stage2.js')
                    return
                break
            else:
                print("An error occurred.")
                return

if __name__ == "__main__":
    start_game()
    exit()
```

```
const fs = require('fs');
const fa = fs.readFileSync('./flag', 'utf-8');

const readline = require('readline').createInterface({
    input: process.stdin,
    output: process.stdout
});

const QUESTION = `
What's my favorite number?

- 1024 is my birthday
- 532 is my last 3 digits of my phone
`;

const CORRECT_ANSWER = 1024;
const EXPECTED_RESULT = 532;

console.log(QUESTION);

readline.question('Guess the number: ', input => {
    const guessedNumber = Number(input);
    console.log(guessedNumber);

    let spinnerInterval;
    let spinnerIndex = 0;
    const spinnerChars = ['|', '/', '-', '\\'];

    const startSpinner = () => {
        spinnerInterval = setInterval(() => {
            process.stdout.write(`\rChecking your answer... ${spinnerChars[spinnerIndex]}`);
            spinnerIndex = (spinnerIndex + 1) % spinnerChars.length;
        }, 100);
    };

    const stopSpinner = () => {
        clearInterval(spinnerInterval);
        process.stdout.write('\rChecking your answer... Done!\n');
    };

    startSpinner();

    setTimeout(() => {
        stopSpinner();
        console.log(`\n=====================================\n`);
        if (guessedNumber === CORRECT_ANSWER) {
            console.log(`Great! You got the number - Awesome!`);
            try {
                const evaluationResult = safeEval(input);
                if (evaluationResult === EXPECTED_RESULT) {
                    displaySuccess();
                } else {
                    displayFailure();
                }
            } catch (error) {
                displayError();
            }
        } else {
            displayFailure();
        }
        readline.close();
    }, 1500);
});

function safeEval(input) {
    const allowedChars = /^[0-9+\-*/.\s]+$/;

    if (!allowedChars.test(input)) {
        throw new Error('Invalid characters detected!');
    }

    return new Function(`return (${input})`)();
}

function displaySuccess() {
    console.log(`Good job! You got it! :)`);
    console.log(`Flag: ${fa.trim()}\n`);
}

function displayFailure() {
    console.log('Oops! Wrong answer! Try again :)\n');
}

function displayError() {
    console.log(`Error occurred! Please try again!\n`);
}
```

#### Solution

Stage 1: `2`, `"2"`, `b"2"`, `f"{2}"`, `"""2"""`, `f"""2"""`, `f"""{2}"""`, `f"{f"{2}"}"`. The last one reuses the same quotes inside an f-string, which needs Python 3.12 or later.

Stage 2: Use `01024`. `Number()` parses strings as decimal and ignores the leading zero, so it returns `1024`. `safeEval()` passes the input to `new Function()`, which runs in non-strict mode, where a leading zero makes a legacy octal literal. Octal `1024` is `532` in decimal, so both checks pass.
