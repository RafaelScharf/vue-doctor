import type { Rule } from "eslint";

export type AnyNode = {
  type: string;
  [key: string]: unknown;
};

export const createRule = (
  ruleName: string,
  create: (context: Rule.RuleContext) => Record<string, unknown>,
): Rule.RuleModule => ({
  meta: {
    type: "problem",
    docs: {
      description: ruleName.replaceAll("-", " "),
    },
    schema: [],
  },
  create: create as Rule.RuleModule["create"],
});

export const isIdentifier = (node: unknown, name?: string): node is AnyNode =>
  Boolean(
    node &&
      typeof node === "object" &&
      (node as AnyNode).type === "Identifier" &&
      (name === undefined || (node as { name?: string }).name === name),
  );

export const getPropertyName = (node: unknown): string | null => {
  if (!node || typeof node !== "object") return null;
  const candidate = node as AnyNode;
  if (candidate.type === "Identifier") return String(candidate.name);
  if (candidate.type === "Literal") return String(candidate.value);
  return null;
};

export const isCallNamed = (node: unknown, names: string[]): boolean => {
  if (!node || typeof node !== "object") return false;
  const candidate = node as AnyNode;
  if (candidate.type !== "CallExpression") return false;
  return isIdentifier(candidate.callee, undefined) && names.includes(String(candidate.callee.name));
};

export const traverse = (
  node: unknown,
  visitor: (node: AnyNode) => void,
  seen: WeakSet<object> = new WeakSet(),
): void => {
  if (!node || typeof node !== "object") return;
  if (seen.has(node)) return;
  seen.add(node);
  const candidate = node as AnyNode;
  visitor(candidate);

  for (const [key, value] of Object.entries(candidate)) {
    if (key === "parent" || key === "loc" || key === "range" || key === "tokens" || key === "comments") {
      continue;
    }
    if (!value) continue;
    if (Array.isArray(value)) {
      for (const item of value) traverse(item, visitor, seen);
    } else if (typeof value === "object" && "type" in value) {
      traverse(value, visitor, seen);
    }
  }
};

export const hasSideEffect = (node: unknown): boolean => {
  let found = false;
  traverse(node, (child) => {
    if (
      child.type === "AssignmentExpression" ||
      child.type === "UpdateExpression" ||
      child.type === "AwaitExpression"
    ) {
      found = true;
    }
    if (isCallNamed(child, ["fetch", "setTimeout", "setInterval", "addEventListener"])) {
      found = true;
    }
  });
  return found;
};

export const literalText = (node: unknown): string | null => {
  if (!node || typeof node !== "object") return null;
  const candidate = node as AnyNode;
  if (candidate.type === "Literal" && typeof candidate.value === "string") return candidate.value;
  if (candidate.type === "TemplateLiteral") {
    return ((candidate.quasis as Array<{ value: { raw: string } }> | undefined) ?? [])
      .map((quasi) => quasi.value.raw)
      .join("${}");
  }
  return null;
};

export const getTemplateAttributeName = (attribute: AnyNode): string | null => {
  if (attribute.type !== "VAttribute") return null;
  const key = attribute.key as AnyNode | undefined;
  if (!key) return null;
  if (key.type === "VIdentifier") return String(key.name);
  if (key.type === "VDirectiveKey") {
    const name = key.name as { name?: string } | undefined;
    const argument = key.argument as { name?: string } | undefined;
    return argument?.name ? `${name?.name}:${argument.name}` : (name?.name ?? null);
  }
  return null;
};

export const hasDirective = (element: AnyNode, directiveName: string): boolean =>
  ((element.startTag as AnyNode | undefined)?.attributes as AnyNode[] | undefined)?.some(
    (attribute) => getTemplateAttributeName(attribute) === directiveName,
  ) ?? false;
