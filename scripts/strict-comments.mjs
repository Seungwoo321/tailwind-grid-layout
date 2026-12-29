const noExplanations = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      explainInCode: "Resolve the ambiguity in the design or code before retaining an explanation.",
    },
  },
  create(context) {
    return {
      Program() {
        for (const token of context.sourceCode.getAllComments()) {
          if (token.type === "Shebang") continue
          context.report({ loc: token.loc, messageId: "explainInCode" })
        }
      },
    }
  },
}

export default {
  linterOptions: { noInlineConfig: true },
  plugins: { localComments: { rules: { "no-explanations": noExplanations } } },
  rules: { "localComments/no-explanations": "error" },
}
