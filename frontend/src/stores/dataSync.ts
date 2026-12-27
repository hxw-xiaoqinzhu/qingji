import { defineStore } from 'pinia';
import { ref } from 'vue';

export type SyncDomain = 'orders' | 'reminders' | 'finance' | 'clients' | 'blocked';

/**
 * Lightweight version-counter bus so keep-alive tab views only refetch
 * when an actual mutation happened in another tab or detail page.
 */
export const useDataSyncStore = defineStore('dataSync', () => {
  const ordersVer = ref(0);
  const remindersVer = ref(0);
  const financeVer = ref(0);
  const clientsVer = ref(0);
  const blockedVer = ref(0);

  function bump(...domains: SyncDomain[]) {
    for (const d of domains) {
      if (d === 'orders') ordersVer.value += 1;
      else if (d === 'reminders') remindersVer.value += 1;
      else if (d === 'finance') financeVer.value += 1;
      else if (d === 'clients') clientsVer.value += 1;
      else if (d === 'blocked') blockedVer.value += 1;
    }
  }

  function resetAll() {
    ordersVer.value += 1;
    remindersVer.value += 1;
    financeVer.value += 1;
    clientsVer.value += 1;
    blockedVer.value += 1;
  }

  return {
    ordersVer,
    remindersVer,
    financeVer,
    clientsVer,
    blockedVer,
    bump,
    resetAll,
  };
});
