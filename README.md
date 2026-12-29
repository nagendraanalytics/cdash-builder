# CDASH form builder

Build blank case report forms from CDASH, see the SDTM mapping on each field, and get suggested edit checks that you can try before anyone programs them.

- **Forms:** 53 forms from CDASHIG 2.3. It opens with eleven that most studies use.
- **Fields:** add, remove, reorder and reword questions, choose code list terms, or add your own question.
- **Edit checks:** suggested for each field and between fields. Change the message, switch them off, or add your own.
- **Try it:** type made-up answers and see which queries appear.
- **Downloads:** an Excel specification with the edit checks, and blank forms with completion guidelines as a web page or PDF.

Everything runs in the browser. There is no server, no key and no network access; the page's security policy blocks it. The study is kept in the visitor's own browser. Answers typed in Try it are never kept.

## Limits

Proof of concept, not validated. Suggested checks and limits are starting points written for this tool, not CDISC content. The workbook is a readable specification, not an import file for an EDC system. Checks across two forms are described but not run. Do not enter real patient data.

## Change it

    python3 build.py               # joins src/ into index.html
    node --test "tests/*.mjs"      # runs the checks

`tools/build_forms.py` rebuilds `src/forms.json` from a copy of the CDISC Rules Engine repository. GitHub Pages serves `index.html` from the main branch.

CDISC content is used under the MIT licence of the CDISC Rules Engine; see `NOTICE`.
