<script setup lang="ts">
import { ref } from 'vue';
import { Avatar, Badge, Button, ProfileHeader } from '@remakelive/ui';
import { useUiLocale } from '@remakelive/ui/advanced';

const { localizedText, n } = useUiLocale();
const text = (key: string, fallback: string) => localizedText({ i18key: 'activityLab.' + key, default: fallback });
const level = ref(5);
</script>

<template>
  <ProfileHeader name="Lin Chen" handle="@lin" :level="text('level', 'Level') + ' ' + n(level)">
    <template #avatar><Avatar name="Lin Chen" colorful :size="44" decorative /></template>
    <template #badge><Badge>{{ text('member', 'Member') }}</Badge></template>
    <template #actions>
      <Button size="sm" @click="level++">{{ text('increase', 'Level up') }}</Button>
    </template>
  </ProfileHeader>
</template>
