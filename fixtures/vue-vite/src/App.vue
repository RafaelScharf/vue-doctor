<template>
  <main>
    <article v-for="(item, index) in items" :key="index" v-if="item.visible">
      <span v-html="item.html" />
    </article>
  </main>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import _ from "lodash";

const props = defineProps<{ title: string }>();
const items = ref([{ visible: true, html: "<strong>Hello</strong>" }]);
const label = ref("");

const bad = computed(() => {
  label.value = props.title;
  return _.camelCase(label.value);
});

watch(
  () => props.title,
  (title) => {
    label.value = title;
  },
);

eval(String(bad.value));
</script>
