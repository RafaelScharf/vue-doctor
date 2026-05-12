import { RuleTester } from "eslint";
import vueParser from "vue-eslint-parser";
import { describe, it } from "vitest";
import { rules } from "../rules/index.js";

const tester = new RuleTester({
  languageOptions: {
    parser: vueParser,
    ecmaVersion: "latest",
    sourceType: "module",
  },
});

describe("vue-doctor rules", () => {
  it("detects security and bundle issues", () => {
    tester.run("no-eval", rules["no-eval"], {
      valid: ["const value = JSON.parse(input)"],
      invalid: [{ code: "eval(input)", errors: 1 }],
    });

    tester.run("no-full-lodash-import", rules["no-full-lodash-import"], {
      valid: ["import debounce from 'lodash/debounce'"],
      invalid: [{ code: "import _ from 'lodash'", errors: 1 }],
    });
  });

  it("detects Vue template issues", () => {
    tester.run("no-v-if-with-v-for", rules["no-v-if-with-v-for"], {
      valid: ['<template><li v-for="item in items" :key="item.id">{{ item.name }}</li></template>'],
      invalid: [
        {
          code: '<template><li v-for="item in items" v-if="item.visible" :key="item.id">{{ item.name }}</li></template>',
          errors: 1,
        },
      ],
    });

    tester.run("stable-v-for-key", rules["stable-v-for-key"], {
      valid: ['<template><li v-for="item in items" :key="item.id">{{ item.name }}</li></template>'],
      invalid: [
        {
          code: '<template><li v-for="(item, index) in items" :key="index">{{ item.name }}</li></template>',
          errors: 1,
        },
      ],
    });
  });
});
