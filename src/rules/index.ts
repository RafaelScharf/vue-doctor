import type { Rule } from "eslint";
import {
  createRule,
  getPropertyName,
  getTemplateAttributeName,
  hasDirective,
  hasSideEffect,
  isCallNamed,
  isIdentifier,
  literalText,
  traverse,
  type AnyNode,
} from "./helpers.js";
import { RULE_HELP } from "./metadata.js";

const report = (context: Rule.RuleContext, node: unknown, ruleName: string, message: string): void => {
  context.report({ node: node as never, message: `${message} ${RULE_HELP[ruleName]}` });
};

const noEval = createRule("no-eval", (context) => ({
  CallExpression(node: AnyNode) {
    if (isIdentifier(node.callee, "eval")) {
      report(context, node, "no-eval", "Avoid eval().");
    }
  },
}));

const noSecretsInClientCode = createRule("no-secrets-in-client-code", (context) => ({
  MemberExpression(node: AnyNode) {
    const propertyName = getPropertyName(node.property);
    if (!propertyName) return;
    if (/^(key|altKey|ctrlKey|metaKey|shiftKey|ruleKey|modeKey|resourceKey)$/i.test(propertyName)) {
      return;
    }
    if (!/(SECRET|TOKEN|PRIVATE|PASSWORD|API_KEY|ACCESS_TOKEN|REFRESH_TOKEN)$/i.test(propertyName)) return;
    if (/^(VITE_|NUXT_PUBLIC_|PUBLIC_)/.test(propertyName)) return;
    report(context, node, "no-secrets-in-client-code", `Potential client secret "${propertyName}" detected.`);
  },
}));

const importRule = (ruleName: string, matches: (source: string) => boolean, message: string) =>
  createRule(ruleName, (context) => ({
    ImportDeclaration(node: AnyNode) {
      const source = (node.source as { value?: unknown }).value;
      if (typeof source === "string" && matches(source)) {
        report(context, node, ruleName, message);
      }
    },
  }));

const noFullLodashImport = importRule(
  "no-full-lodash-import",
  (source) => source === "lodash",
  "Avoid importing the full lodash package.",
);
const noMoment = importRule("no-moment", (source) => source === "moment", "Avoid moment in client bundles.");
const preferDynamicImport = importRule(
  "prefer-dynamic-import",
  (source) => ["chart.js", "three", "monaco-editor", "mapbox-gl"].includes(source),
  "This dependency is usually heavy enough to lazy-load.",
);
const noBarrelImport = importRule(
  "no-barrel-import",
  (source) => /^(\.\/|\.\.\/)$/.test(source) || source.endsWith("/index"),
  "Avoid local barrel imports in performance-sensitive code.",
);

const noMutatingProps = createRule("no-mutating-props", (context) => {
  const isPropsMutation = (node: AnyNode): boolean => {
    if (node.type !== "MemberExpression") return false;
    const object = node.object as AnyNode | undefined;
    if (isIdentifier(object, "props")) return true;
    const memberObject = object as AnyNode | undefined;
    return (
      memberObject?.type === "MemberExpression" &&
      isIdentifier(memberObject.object, "this") &&
      getPropertyName(memberObject.property) === "$props"
    );
  };
  return {
    AssignmentExpression(node: AnyNode) {
      if (isPropsMutation(node.left as AnyNode)) {
        report(context, node, "no-mutating-props", "Do not mutate props.");
      }
    },
    UpdateExpression(node: AnyNode) {
      if (isPropsMutation(node.argument as AnyNode)) {
        report(context, node, "no-mutating-props", "Do not mutate props.");
      }
    },
  };
});

const noSideEffectInComputed = createRule("no-side-effect-in-computed", (context) => ({
  CallExpression(node: AnyNode) {
    if (isCallNamed(node, ["computed"]) && hasSideEffect((node.arguments as unknown[] | undefined)?.[0])) {
      report(context, node, "no-side-effect-in-computed", "Computed getter contains side effects.");
    }
  },
  Property(node: AnyNode) {
    if (getPropertyName(node.key) === "computed" && hasSideEffect(node.value)) {
      report(context, node, "no-side-effect-in-computed", "Options API computed block contains side effects.");
    }
  },
}));

const noWatchForDerivedState = createRule("no-watch-for-derived-state", (context) => ({
  CallExpression(node: AnyNode) {
    if (!isCallNamed(node, ["watch", "watchEffect"])) return;
    const callback = (node.arguments as unknown[] | undefined)?.[1] ?? (node.arguments as unknown[] | undefined)?.[0];
    let writesRef = false;
    traverse(callback, (child) => {
      if (child.type === "AssignmentExpression") {
        const left = child.left as AnyNode;
        if (left.type === "MemberExpression" && getPropertyName(left.property) === "value") writesRef = true;
      }
    });
    if (writesRef) {
      report(context, node, "no-watch-for-derived-state", "Watcher appears to copy derived state into a ref.");
    }
  },
}));

const noWatchChain = createRule("no-watch-chain", (context) => ({
  CallExpression(node: AnyNode) {
    if (!isCallNamed(node, ["watch", "watchEffect"])) return;
    const callback = (node.arguments as unknown[] | undefined)?.[1] ?? (node.arguments as unknown[] | undefined)?.[0];
    let nested = false;
    traverse(callback, (child) => {
      if (child !== node && isCallNamed(child, ["watch", "watchEffect"])) nested = true;
    });
    if (nested) report(context, node, "no-watch-chain", "Watcher creates another watcher.");
  },
}));

const requireWatchCleanup = createRule("require-watch-cleanup", (context) => ({
  CallExpression(node: AnyNode) {
    if (!isCallNamed(node, ["watch", "watchEffect"])) return;
    const args = (node.arguments as AnyNode[] | undefined) ?? [];
    const callback = args[1] ?? args[0];
    if (!callback || !["FunctionExpression", "ArrowFunctionExpression"].includes(callback.type)) return;
    let startsResource = false;
    traverse(callback.body, (child) => {
      if (isCallNamed(child, ["fetch", "setTimeout", "setInterval", "addEventListener"])) startsResource = true;
    });
    const params = (callback.params as unknown[] | undefined) ?? [];
    if (startsResource && params.length < (isCallNamed(node, ["watch"]) ? 3 : 1)) {
      report(context, node, "require-watch-cleanup", "Watcher starts work without accepting a cleanup callback.");
    }
  },
}));

const preferComputed = createRule("prefer-computed", (context) => ({
  CallExpression(node: AnyNode) {
    if (isCallNamed(node, ["watch"]) && ((node.arguments as unknown[] | undefined)?.length ?? 0) >= 2) {
      const callback = (node.arguments as unknown[])[1];
      if (hasSideEffect(callback)) return;
      report(context, node, "prefer-computed", "Watcher may be a pure derivation.");
    }
  },
}));

const preferShallowRefLargeImmutable = createRule("prefer-shallow-ref-large-immutable", (context) => ({
  CallExpression(node: AnyNode) {
    if (!isCallNamed(node, ["ref", "reactive"])) return;
    const firstArg = (node.arguments as AnyNode[] | undefined)?.[0];
    if (!firstArg) return;
    const elements = firstArg.type === "ArrayExpression" ? ((firstArg.elements as unknown[] | undefined)?.length ?? 0) : 0;
    const properties = firstArg.type === "ObjectExpression" ? ((firstArg.properties as unknown[] | undefined)?.length ?? 0) : 0;
    if (elements >= 20 || properties >= 20) {
      report(context, node, "prefer-shallow-ref-large-immutable", "Large literal passed to deep reactivity API.");
    }
  },
}));

const noGenericHandlerNames = createRule("no-generic-handler-names", (context) => {
  const genericPattern = /^handle(?:Click|Change|Submit|Input|Close|Open)$/;
  const checkName = (node: AnyNode, name: string | null) => {
    if (name && genericPattern.test(name)) {
      report(context, node, "no-generic-handler-names", `Generic handler name "${name}" found.`);
    }
  };
  return {
    FunctionDeclaration(node: AnyNode) {
      checkName(node, isIdentifier(node.id) ? String(node.id.name) : null);
    },
    VariableDeclarator(node: AnyNode) {
      checkName(node, isIdentifier(node.id) ? String(node.id.name) : null);
    },
    Property(node: AnyNode) {
      checkName(node, getPropertyName(node.key));
    },
  };
});

const noMixedOptionsComposition = createRule("no-mixed-options-composition-in-component", (context) => ({
  ExportDefaultDeclaration(node: AnyNode) {
    const declaration = node.declaration as AnyNode;
    if (declaration?.type !== "ObjectExpression") return;
    const names = ((declaration.properties as AnyNode[] | undefined) ?? []).map((property) => getPropertyName(property.key));
    if (names.includes("setup") && names.some((name) => ["data", "methods", "computed", "watch"].includes(name ?? ""))) {
      report(context, node, "no-mixed-options-composition-in-component", "Component mixes setup() with Options API state.");
    }
  },
}));

const noManyBooleanProps = createRule("no-many-boolean-props", (context) => ({
  Property(node: AnyNode) {
    if (getPropertyName(node.key) !== "props") return;
    const value = node.value as AnyNode;
    if (value?.type !== "ObjectExpression") return;
    let count = 0;
    for (const property of (value.properties as AnyNode[] | undefined) ?? []) {
      const propValue = property.value as AnyNode;
      if (isIdentifier(propValue, "Boolean")) count++;
      if (propValue?.type === "ObjectExpression") {
        count += ((propValue.properties as AnyNode[] | undefined) ?? []).some(
          (inner) => getPropertyName(inner.key) === "type" && isIdentifier(inner.value, "Boolean"),
        )
          ? 1
          : 0;
      }
    }
    if (count >= 5) report(context, node, "no-many-boolean-props", `Component declares ${count} boolean props.`);
  },
}));

const noGiantComponent = createRule("no-giant-component", (context) => ({
  Program(node: AnyNode) {
    if (!context.filename.endsWith(".vue")) return;
    if (context.sourceCode.lines.length > 350) {
      report(context, node, "no-giant-component", `Component has ${context.sourceCode.lines.length} lines.`);
    }
  },
}));

const literalStyleRule = (ruleName: string, pattern: RegExp, message: string) =>
  createRule(ruleName, (context) => ({
    Literal(node: AnyNode) {
      const text = literalText(node);
      if (text && pattern.test(text)) report(context, node, ruleName, message);
    },
    TemplateLiteral(node: AnyNode) {
      const text = literalText(node);
      if (text && pattern.test(text)) report(context, node, ruleName, message);
    },
  }));

const noLayoutPropertyAnimation = literalStyleRule(
  "no-layout-property-animation",
  /(transition|animate)[^;]*(width|height|top|left|right|bottom|margin|padding)/i,
  "Animation targets layout properties.",
);
const noPermanentWillChange = literalStyleRule(
  "no-permanent-will-change",
  /will-change\s*:\s*(?!auto)/i,
  "Permanent will-change declaration detected.",
);
const noUntrustedTemplate = literalStyleRule(
  "no-untrusted-template",
  /\btemplate\s*:/i,
  "Dynamic template string detected.",
);

const templateRule = (
  ruleName: string,
  visitor: (context: Rule.RuleContext) => Record<string, (node: AnyNode) => void>,
): Rule.RuleModule =>
  createRule(ruleName, (context) => {
    const parserServices = context.sourceCode.parserServices as {
      defineTemplateBodyVisitor?: (
        templateVisitor: Record<string, (node: AnyNode) => void>,
        scriptVisitor?: Record<string, unknown>,
      ) => Record<string, unknown>;
    };
    if (!parserServices.defineTemplateBodyVisitor) return {};
    return parserServices.defineTemplateBodyVisitor(visitor(context));
  });

const stableVForKey = templateRule("stable-v-for-key", (context) => ({
  VElement(node: AnyNode) {
    if (!hasDirective(node, "for")) return;
    const attrs = ((node.startTag as AnyNode).attributes as AnyNode[] | undefined) ?? [];
    const keyAttr = attrs.find((attr) => getTemplateAttributeName(attr) === "bind:key" || getTemplateAttributeName(attr) === "key");
    const keyText = keyAttr ? context.sourceCode.getText(keyAttr as never) : "";
    if (!keyAttr || /\b(index|idx|i)\b/.test(keyText)) {
      report(context, node, "stable-v-for-key", "v-for is missing a stable key.");
    }
  },
}));

const noVHtmlUntrusted = templateRule("no-v-html-untrusted", (context) => ({
  VAttribute(node: AnyNode) {
    if (getTemplateAttributeName(node) === "html") {
      report(context, node, "no-v-html-untrusted", "v-html usage detected.");
    }
  },
}));

const noVIfWithVFor = templateRule("no-v-if-with-v-for", (context) => ({
  VElement(node: AnyNode) {
    if (hasDirective(node, "if") && hasDirective(node, "for")) {
      report(context, node, "no-v-if-with-v-for", "Element combines v-if and v-for.");
    }
  },
}));

const noUncontrolledFormPatterns = templateRule("no-uncontrolled-form-patterns", (context) => ({
  VElement(node: AnyNode) {
    const name = String((node.rawName as string | undefined) ?? "");
    if (!["input", "textarea", "select"].includes(name)) return;
    if (hasDirective(node, "model")) return;
    if (hasDirective(node, "bind:value") && !hasDirective(node, "on:input") && !hasDirective(node, "on:update:modelValue")) {
      report(context, node, "no-uncontrolled-form-patterns", "Form value binding has no update listener.");
    }
  },
}));

const preferVMemoForLargeList = templateRule("prefer-v-memo-for-large-list", (context) => ({
  VElement(node: AnyNode) {
    if (hasDirective(node, "for") && !hasDirective(node, "memo") && !hasDirective(node, "once")) {
      const childCount = ((node.children as unknown[] | undefined) ?? []).length;
      if (childCount >= 3) report(context, node, "prefer-v-memo-for-large-list", "Complex v-for row has no v-memo.");
    }
  },
}));

const preferVOnceStaticTree = templateRule("prefer-v-once-static-tree", (context) => ({
  VElement(node: AnyNode) {
    if (hasDirective(node, "once")) return;
    const attrs = ((node.startTag as AnyNode | undefined)?.attributes as AnyNode[] | undefined) ?? [];
    const dynamicAttrs = attrs.filter((attr) => getTemplateAttributeName(attr)?.includes(":"));
    const childCount = ((node.children as unknown[] | undefined) ?? []).length;
    if (dynamicAttrs.length === 0 && childCount >= 8) {
      report(context, node, "prefer-v-once-static-tree", "Large static subtree has no v-once.");
    }
  },
}));

const nuxtPreferUseAsyncData = createRule("nuxt-prefer-use-async-data", (context) => ({
  CallExpression(node: AnyNode) {
    if (!isCallNamed(node, ["onMounted"])) return;
    if (hasSideEffect((node.arguments as unknown[] | undefined)?.[0])) {
      report(context, node, "nuxt-prefer-use-async-data", "Nuxt data fetch appears to run only on mounted.");
    }
  },
}));

const nuxtNoSecretInRuntimeConfig = createRule("nuxt-no-secret-in-runtime-config", (context) => ({
  MemberExpression(node: AnyNode) {
    const text = context.sourceCode.getText(node as never);
    if (/useRuntimeConfig\(\)(?!\.public).*(secret|token|key|password)/i.test(text)) {
      report(context, node, "nuxt-no-secret-in-runtime-config", "Private runtime config appears in client-readable code.");
    }
  },
}));

const nuxtMissingHeadMetadata = createRule("nuxt-missing-head-metadata", (context) => ({
  Program(node: AnyNode) {
    const filename = context.filename;
    if (!/\/pages\/.+\.vue$/.test(filename)) return;
    const source = context.sourceCode.getText();
    if (!/\b(useHead|definePageMeta)\s*\(/.test(source)) {
      report(context, node, "nuxt-missing-head-metadata", "Nuxt page has no head/page metadata call.");
    }
  },
}));

const nuxtNoNativeScript = templateRule("nuxt-no-native-script", (context) => ({
  VElement(node: AnyNode) {
    if (String(node.rawName) === "script") {
      report(context, node, "nuxt-no-native-script", "Raw script tag in Nuxt template.");
    }
  },
}));

export const rules: Record<string, Rule.RuleModule> = {
  "no-side-effect-in-computed": noSideEffectInComputed,
  "no-watch-for-derived-state": noWatchForDerivedState,
  "no-watch-chain": noWatchChain,
  "require-watch-cleanup": requireWatchCleanup,
  "no-mutating-props": noMutatingProps,
  "prefer-computed": preferComputed,
  "prefer-shallow-ref-large-immutable": preferShallowRefLargeImmutable,
  "stable-v-for-key": stableVForKey,
  "no-v-html-untrusted": noVHtmlUntrusted,
  "no-v-if-with-v-for": noVIfWithVFor,
  "no-uncontrolled-form-patterns": noUncontrolledFormPatterns,
  "prefer-v-memo-for-large-list": preferVMemoForLargeList,
  "prefer-v-once-static-tree": preferVOnceStaticTree,
  "no-layout-property-animation": noLayoutPropertyAnimation,
  "no-permanent-will-change": noPermanentWillChange,
  "no-giant-component": noGiantComponent,
  "no-many-boolean-props": noManyBooleanProps,
  "no-generic-handler-names": noGenericHandlerNames,
  "no-mixed-options-composition-in-component": noMixedOptionsComposition,
  "no-eval": noEval,
  "no-secrets-in-client-code": noSecretsInClientCode,
  "no-untrusted-template": noUntrustedTemplate,
  "no-full-lodash-import": noFullLodashImport,
  "no-moment": noMoment,
  "prefer-dynamic-import": preferDynamicImport,
  "no-barrel-import": noBarrelImport,
  "nuxt-no-secret-in-runtime-config": nuxtNoSecretInRuntimeConfig,
  "nuxt-prefer-use-async-data": nuxtPreferUseAsyncData,
  "nuxt-missing-head-metadata": nuxtMissingHeadMetadata,
  "nuxt-no-native-script": nuxtNoNativeScript,
};
