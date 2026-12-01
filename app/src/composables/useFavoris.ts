import { ref, watch } from 'vue';
import { ecrire, lire } from '@/services/stockage';

const favoris = ref<number[]>([]);
let surveillanceInstallee = false;

export function estListeFavoris(x: unknown): x is number[] {
  return Array.isArray(x)
    && x.every((id: unknown) => typeof id === 'number' && Number.isInteger(id));
}

export async function restaurerFavoris(): Promise<void> {
  favoris.value = await lire<number[]>('favoris', [], estListeFavoris);

  if (!surveillanceInstallee) {
    watch(favoris, async (valeur) => {
      await ecrire('favoris', valeur);
    }, { deep: true });
    surveillanceInstallee = true;
  }
}

export function useFavoris() {
  function estFavori(platId: number): boolean {
    return favoris.value.includes(platId);
  }

  async function basculer(platId: number): Promise<void> {
    if (estFavori(platId)) {
      favoris.value = favoris.value.filter((id) => id !== platId);
    } else {
      favoris.value = [...favoris.value, platId];
    }
  }

  return { favoris, estFavori, basculer };
}
