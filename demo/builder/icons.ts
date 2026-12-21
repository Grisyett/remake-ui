import IconType from '../../packages/icons/icons/IconType.vue';
import IconParagraph from '../../packages/icons/icons/IconParagraph.vue';
import IconMountain from '../../packages/icons/icons/IconMountain.vue';
import IconFile from '../../packages/icons/icons/IconFile.vue';
import IconMinus from '../../packages/icons/icons/IconMinus.vue';
import IconButton from '../../packages/icons/icons/IconButton.vue';
import IconSearch from '../../packages/icons/icons/IconSearch.vue';
import IconCopy from '../../packages/icons/icons/IconCopy.vue';
import IconKeyboard from '../../packages/icons/icons/IconKeyboard.vue';
import IconDiamond from '../../packages/icons/icons/IconDiamond.vue';
import IconChart from '../../packages/icons/icons/IconChart.vue';
import IconWarning from '../../packages/icons/icons/IconWarning.vue';
import IconArchive from '../../packages/icons/icons/IconArchive.vue';
import IconUser from '../../packages/icons/icons/IconUser.vue';
import IconRows from '../../packages/icons/icons/IconRows.vue';
import IconClock from '../../packages/icons/icons/IconClock.vue';
import IconCheck from '../../packages/icons/icons/IconCheck.vue';
import type { BlockId } from '../builder';

export const blockIcons = {
  Heading: IconType, Text: IconParagraph, Landscape: IconMountain, Card: IconFile, Separator: IconMinus,
  BaseButton: IconButton, SearchInput: IconSearch, CopyButton: IconCopy, Kbd: IconKeyboard,
  Badge: IconDiamond, Progress: IconChart, BaseAlert: IconWarning, BaseEmptyState: IconArchive,
  ConnectionStatus: IconCheck, ProfileHeader: IconUser, EventCard: IconFile, TaskProgress: IconChart,
  Avatar: IconUser, Skeleton: IconRows, Spinner: IconClock,
  BaseTextField: IconType, BaseTextArea: IconParagraph, BaseSwitch: IconButton, BaseCheckbox: IconCheck, BaseSlider: IconRows,
};
export const groups: { label: string; items: BlockId[] }[] = [
  { label: 'builder.groups.text', items: ['Heading', 'Text', 'Landscape', 'Card', 'Separator', 'Avatar', 'ProfileHeader', 'EventCard'] },
  { label: 'builder.groups.controls', items: ['BaseButton', 'SearchInput', 'BaseTextField', 'BaseTextArea', 'BaseSwitch', 'BaseCheckbox', 'BaseSlider', 'CopyButton', 'Kbd'] },
  { label: 'builder.groups.indicators', items: ['Badge', 'Progress', 'TaskProgress', 'ConnectionStatus', 'BaseAlert', 'BaseEmptyState', 'Skeleton', 'Spinner'] },
];
