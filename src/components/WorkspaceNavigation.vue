<script setup lang="ts">
import { useId, type Component } from 'vue';

interface Destination {
  id: string;
  label: string;
  icon?: Component;
  href?: string;
  to?: unknown;
  count?: number;
  disabled?: boolean;
}

defineProps<{
  label: string;
  sections: readonly { id: string; label: string; items: readonly Destination[] }[];
  collapsed?: boolean;
  current?: string;
  linkComponent?: Component;
}>();
defineEmits<{ select: [id: string] }>();
const prefix = useId();
</script>

<template>
  <nav class="rm-workspace-nav app-navigation" :class="{ 'app-navigation--collapsed': collapsed }" :aria-label="label">
    <section v-for="section in sections" :key="section.id" class="app-navigation__section"
      :aria-labelledby="prefix + '-' + section.id">
      <h2 :id="prefix + '-' + section.id" class="app-navigation__heading">{{ section.label }}</h2>
      <ul class="app-navigation__list">
        <li v-for="item in section.items" :key="item.id">
          <component :is="item.disabled ? 'button' : linkComponent && item.to !== undefined ? linkComponent : (item.href ? 'a' : 'button')"
            class="app-navigation__link"
            :class="{ 'app-navigation__link--active': current === item.id }"
            v-bind="item.disabled ? { type: 'button', disabled: true }
              : linkComponent && item.to !== undefined ? { to: item.to, exactActiveClass: 'app-navigation__link--active' }
              : { href: item.href, type: item.href ? undefined : 'button', 'aria-current': current === item.id ? 'page' : undefined }"
            :aria-label="collapsed ? item.label : undefined" :title="collapsed ? item.label : undefined"
            @click="!item.disabled && $emit('select', item.id)">
            <component v-if="item.icon" :is="item.icon" class="app-navigation__icon" aria-hidden="true" />
            <span v-else-if="collapsed" aria-hidden="true">{{ Array.from(item.label)[0] }}</span>
            <span v-if="!collapsed" class="app-navigation__label">{{ item.label }}</span>
            <span v-if="!collapsed && item.count !== undefined" class="rm-workspace-nav__count">{{ item.count }}</span>
          </component>
        </li>
      </ul>
    </section>
  </nav>
</template>
