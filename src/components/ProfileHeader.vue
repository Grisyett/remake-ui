<script setup lang="ts">
import Avatar from './Avatar.vue';

withDefaults(defineProps<{
  name: string;
  handle?: string;
  level?: string;
  avatarSrc?: string | null;
  avatarSize?: number;
}>(), { avatarSize: 44 });
</script>

<template>
  <div class="rm-profile-header">
    <slot name="avatar">
      <Avatar :name="name" :src="avatarSrc" :size="avatarSize" decorative />
    </slot>
    <span class="rm-profile-header__names">
      <strong>{{ name }}</strong>
      <span v-if="handle" class="rm-profile-header__handle">{{ handle }}</span>
      <slot name="badge" />
    </span>
    <span v-if="level" class="rm-profile-header__level">{{ level }}</span>
    <slot name="actions" />
  </div>
</template>
