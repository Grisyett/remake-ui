<script setup lang="ts">
import { computed, ref } from 'vue';
import { Button, TutorialGallery, type TutorialEntry, type TutorialLabels } from '@remakelive/ui';
import { useUiLocale } from '@remakelive/ui/advanced';
import { IconFlow, IconLink, IconPuzzle, IconLayers, IconCoins, IconShield, IconChat, IconChart, IconGear } from '@remakelive/ui/icons';

const { locale, localizedText, n } = useUiLocale();
const fallback = {
  "catalog": "Catalog",
  "search": "Search tutorials",
  "clear": "Clear search",
  "category": "Category",
  "all": "All",
  "sort": "Sort by",
  "recommended": "Recommended",
  "alphabetical": "Title A–Z",
  "shortest": "Fewest steps",
  "empty": "No tutorials found",
  "reset": "Clear filters",
  "back": "Back",
  "start": "Start tutorial",
  "completed": "Completed",
  "guide": "guide",
  "guides": "guides",
  "step": "step",
  "steps": "steps",
  "next": "Next",
  "finish": "Finish",
  "previous": "Previous",
  "cancel": "Exit tutorial",
  "blocked": "Install a plugin to try this tutorial.",
  "automations": "Automations",
  "title0": "Reply to a gift",
  "summary0": "Send a thank-you message automatically.",
  "step0_0": "Create a gift rule.",
  "step0_1": "Choose the gift that triggers the rule.",
  "step0_2": "Add a message and test the rule.",
  "connection": "Connection",
  "title1": "Connect your first stream",
  "summary1": "Check that channel events arrive.",
  "step1_0": "Choose a platform.",
  "step1_1": "Enter your channel name and connect.",
  "step1_2": "Open the feed to see events.",
  "plugins": "Plugins",
  "title2": "Review a plugin",
  "summary2": "Check permissions before installing.",
  "step2_0": "Select a plugin from the catalog.",
  "step2_1": "Review the author, version and permissions.",
  "overlays": "Overlays",
  "title3": "Add an alert to OBS",
  "summary3": "Preview an alert and use it in a scene.",
  "step3_0": "Open Widgets in Gateway.",
  "step3_1": "Preview the design.",
  "step3_2": "Copy the alert URL.",
  "step3_3": "Add it as a browser source in OBS.",
  "points": "Points",
  "title4": "Set up rewards",
  "summary4": "Set a value for each interaction.",
  "step4_0": "Select an interaction.",
  "step4_1": "Set the points and save.",
  "diagnostics": "Diagnostics",
  "title5": "Check connection health",
  "summary5": "Identify the latest connection error.",
  "step5_0": "Open Diagnostics.",
  "step5_1": "Filter by platform.",
  "step5_2": "Review the latest warning.",
  "feed": "Live feed",
  "title6": "Filter messages",
  "summary6": "Find a message without stopping the stream.",
  "step6_0": "Choose an event type.",
  "step6_1": "Enter a name in the search field.",
  "analytics": "Analytics",
  "title7": "Compare sessions",
  "summary7": "Explore activity over the last seven days.",
  "step7_0": "Select the seven-day range.",
  "step7_1": "Open Sessions and compare duration.",
  "settings": "Settings",
  "title8": "Change language",
  "summary8": "Set your preferred interface language.",
  "step8_0": "Open Settings.",
  "step8_1": "Choose the interface language.",
  "title9": "Limit repetitions",
  "summary9": "Prevent a rule from firing too often.",
  "step9_0": "Open a rule.",
  "step9_1": "Set the minimum interval between runs.",
  "title10": "Update a plugin",
  "summary10": "Review changes in a new version.",
  "step10_0": "Open Updates.",
  "step10_1": "Review the changes.",
  "step10_2": "Confirm the update.",
  "title11": "Inspect an event",
  "summary11": "View the details of a message.",
  "step11_0": "Pause scrolling.",
  "step11_1": "Select a message.",
  "step11_2": "Open details."
};
const text = (key: keyof typeof fallback) => localizedText({ i18key: 'tutorials.' + key, default: fallback[key] });
const labels = computed<TutorialLabels>(() => ({
  title: text('catalog'),
  search: text('search'),
  clear: text('clear'),
  category: text('category'),
  all: text('all'),
  sort: text('sort'),
  recommended: text('recommended'),
  alphabetical: text('alphabetical'),
  shortest: text('shortest'),
  empty: text('empty'),
  reset: text('reset'),
  back: text('back'),
  start: text('start'),
  completed: text('completed'),
  guides: count => n(count) + ' ' + text(count === 1 ? 'guide' : 'guides'),
  steps: count => n(count) + ' ' + text(count === 1 ? 'step' : 'steps'),
}));
const categories = computed(() => [
  { id: 'automations', label: text('automations'), icon: IconFlow, color: '#9284fa' },
  { id: 'connection', label: text('connection'), icon: IconLink, color: '#20b7d9' },
  { id: 'plugins', label: text('plugins'), icon: IconPuzzle, color: '#7895ff' },
  { id: 'overlays', label: text('overlays'), icon: IconLayers, color: '#659df4' },
  { id: 'points', label: text('points'), icon: IconCoins, color: '#aa84fa' },
  { id: 'diagnostics', label: text('diagnostics'), icon: IconShield, color: '#4aa3bb' },
  { id: 'feed', label: text('feed'), icon: IconChat, color: '#719bea' },
  { id: 'analytics', label: text('analytics'), icon: IconChart, color: '#67a3ff' },
  { id: 'settings', label: text('settings'), icon: IconGear, color: '#6b9bde' },
]);
const completed = ref(new Set<string>());
const entries = computed<TutorialEntry[]>(() => [
  { id: 'guide0', category: 'automations', title: text('title0'), description: text('summary0'), steps: [text('step0_0'), text('step0_1'), text('step0_2')] },
  { id: 'guide1', category: 'connection', title: text('title1'), description: text('summary1'), steps: [text('step1_0'), text('step1_1'), text('step1_2')] },
  { id: 'guide2', category: 'plugins', title: text('title2'), description: text('summary2'), steps: [text('step2_0'), text('step2_1')] },
  { id: 'guide3', category: 'overlays', title: text('title3'), description: text('summary3'), steps: [text('step3_0'), text('step3_1'), text('step3_2'), text('step3_3')] },
  { id: 'guide4', category: 'points', title: text('title4'), description: text('summary4'), steps: [text('step4_0'), text('step4_1')] },
  { id: 'guide5', category: 'diagnostics', title: text('title5'), description: text('summary5'), steps: [text('step5_0'), text('step5_1'), text('step5_2')] },
  { id: 'guide6', category: 'feed', title: text('title6'), description: text('summary6'), steps: [text('step6_0'), text('step6_1')] },
  { id: 'guide7', category: 'analytics', title: text('title7'), description: text('summary7'), steps: [text('step7_0'), text('step7_1')] },
  { id: 'guide8', category: 'settings', title: text('title8'), description: text('summary8'), steps: [text('step8_0'), text('step8_1')] },
  { id: 'guide9', category: 'automations', title: text('title9'), description: text('summary9'), steps: [text('step9_0'), text('step9_1')] },
  { id: 'guide10', category: 'plugins', title: text('title10'), description: text('summary10'), steps: [text('step10_0'), text('step10_1'), text('step10_2')], requirement: text('blocked') },
  { id: 'guide11', category: 'feed', title: text('title11'), description: text('summary11'), steps: [text('step11_0'), text('step11_1'), text('step11_2')] },
].map(item => ({ ...item, completed: completed.value.has(item.id) })));
const running = ref('');
const current = ref(0);
function launch(entry: TutorialEntry) {
  current.value = 0;
  running.value = entry.id;
}
function advance(entry: TutorialEntry) {
  if (current.value + 1 < entry.steps.length) current.value++;
  else {
    completed.value.add(entry.id);
    running.value = '';
  }
}
</script>

<template>
  <TutorialGallery :categories="categories" :entries="entries" :labels="labels" :locale="locale"
    @launch="launch" @update:selected="running = ''">
    <template #preview="{ entry }">
      <div v-if="running === entry.id" role="status">
        <progress :value="current + 1" :max="entry.steps.length" :aria-label="entry.title" />
        <p><strong>{{ current + 1 }} / {{ entry.steps.length }}</strong> · {{ entry.steps[current] }}</p>
      </div>
    </template>
    <template v-if="running" #actions="{ entry }">
        <Button variant="ghost" @click="running = ''">{{ text('cancel') }}</Button>
        <Button :disabled="current === 0" @click="current--">{{ text('previous') }}</Button>
        <Button variant="primary" @click="advance(entry)">{{ text(current + 1 === entry.steps.length ? 'finish' : 'next') }}</Button>
    </template>
  </TutorialGallery>
</template>
