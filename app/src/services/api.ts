import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  Timestamp,
  where,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '@/firebase';
import type {
  Categorie,
  Commande,
  LigneCommande,
  NouvelleCommande,
  Plat,
  StatutCommande,
} from '@/types/gargote';

type Donnees = DocumentData;
type DocumentPlat = { id: string; donnees: Donnees };

export class ErreurApi extends Error {
  constructor(
    message: string,
    public statut: number,
    public details: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'ErreurApi';
  }
}

function lireId(valeur: unknown, idDocument: string): number {
  if ((valeur === undefined || valeur === null) && !idDocument) {
    throw new Error('Identifiant Firestore manquant.');
  }
  const id = Number(valeur ?? idDocument);
  if (!Number.isSafeInteger(id)) {
    throw new Error(`Identifiant Firestore invalide : ${idDocument}`);
  }
  return id;
}

function lireTexte(valeur: unknown, champ: string): string {
  if (typeof valeur !== 'string') {
    throw new Error(`Champ Firestore invalide : ${champ}`);
  }
  return valeur;
}

function lireNombre(valeur: unknown, champ: string): number {
  const nombre = Number(valeur);
  if (!Number.isFinite(nombre)) {
    throw new Error(`Champ Firestore invalide : ${champ}`);
  }
  return nombre;
}

function lirePrix(valeur: unknown, champ: string): string {
  const montant = lireNombre(valeur, champ);
  return montant.toFixed(2);
}

function convertirCategorie(donnees: Donnees, idDocument: string): Categorie {
  return {
    id: lireId(donnees.id, idDocument),
    nom: lireTexte(donnees.nom, 'nom de catégorie'),
  };
}

function convertirPlat(
  donnees: Donnees,
  idDocument: string,
  categories: Categorie[],
): Plat {
  const categorieId = lireId(donnees.categorie_id, '');
  if (typeof donnees.disponible !== 'boolean') {
    throw new Error('Champ Firestore invalide : disponibilité du plat');
  }

  return {
    id: lireId(donnees.id, idDocument),
    nom: lireTexte(donnees.nom, 'nom de plat'),
    description: typeof donnees.description === 'string' ? donnees.description : '',
    prix: lirePrix(donnees.prix, 'prix du plat'),
    categorie_id: categorieId,
    disponible: donnees.disponible,
    categorie: categories.find((categorie) => categorie.id === categorieId) ?? null,
  };
}

function convertirLigne(donnees: Donnees): LigneCommande {
  return {
    plat_id: lireId(donnees.plat_id, ''),
    nom: lireTexte(donnees.nom, 'nom du plat commandé'),
    quantite: lireNombre(donnees.quantite, 'quantité commandée'),
    prix_unitaire: lirePrix(donnees.prix_unitaire, 'prix unitaire'),
    sous_total: lirePrix(donnees.sous_total, 'sous-total'),
  };
}

function convertirCommande(donnees: Donnees, idDocument: string): Commande {
  const date = donnees.date instanceof Timestamp
    ? donnees.date.toDate().toISOString()
    : lireTexte(donnees.date, 'date de commande');
  if (!estStatutCommande(donnees.statut)) {
    throw new Error(`Statut de commande invalide : ${idDocument}`);
  }
  if (!Array.isArray(donnees.lignes)) {
    throw new Error(`Lignes de commande invalides : ${idDocument}`);
  }

  return {
    id: idDocument,
    table: lireNombre(donnees.table, 'table de commande'),
    date,
    statut: donnees.statut,
    total: lirePrix(donnees.total, 'total de commande'),
    lignes: donnees.lignes.map((ligne: Donnees) => convertirLigne(ligne)),
  };
}

async function trouverPlat(id: number): Promise<DocumentPlat | null> {
  const document = await getDoc(doc(db, 'plats', String(id)));
  if (document.exists()) {
    return { id: document.id, donnees: document.data() };
  }

  const resultats = await getDocs(query(collection(db, 'plats'), where('id', '==', id)));
  const resultat = resultats.docs[0];
  return resultat ? { id: resultat.id, donnees: resultat.data() } : null;
}

async function trouverCategorie(id: number): Promise<Categorie | null> {
  const document = await getDoc(doc(db, 'categories', String(id)));
  if (document.exists()) {
    return convertirCategorie(document.data(), document.id);
  }

  const resultats = await getDocs(query(collection(db, 'categories'), where('id', '==', id)));
  const categorie = resultats.docs[0];
  return categorie ? convertirCategorie(categorie.data(), categorie.id) : null;
}

async function chargerCategories(): Promise<Categorie[]> {
  const resultats = await getDocs(collection(db, 'categories'));
  return resultats.docs.map((categorie) =>
    convertirCategorie(categorie.data(), categorie.id),
  );
}

function estStatutCommande(valeur: unknown): valeur is StatutCommande {
  return typeof valeur === 'string'
    && ['en_attente', 'confirmee', 'terminee', 'annulee'].includes(valeur);
}

export default {
  async getCategories(): Promise<Categorie[]> {
    return chargerCategories();
  },

  async getPlat(id: number): Promise<Plat> {
    const plat = await trouverPlat(id);
    if (!plat) {
      throw new ErreurApi('Plat introuvable.', 404);
    }

    const categorieId = lireId(plat.donnees.categorie_id, '');
    const categorie = await trouverCategorie(categorieId);
    return convertirPlat(plat.donnees, plat.id, categorie ? [categorie] : []);
  },

  async getPlats(categorieId?: number | null): Promise<Plat[]> {
    const platsRef = collection(db, 'plats');
    const resultats = await getDocs(
      categorieId != null
        ? query(platsRef, where('categorie_id', '==', categorieId))
        : platsRef,
    );
    const categories = await chargerCategories();
    return resultats.docs.map((plat) =>
      convertirPlat(plat.data(), plat.id, categories),
    );
  },

  async creerCommande(commande: NouvelleCommande): Promise<Commande> {
    if (!Number.isInteger(commande.table) || commande.table < 1 || commande.table > 20) {
      throw new ErreurApi(
        'Le numéro de table doit être un entier entre 1 et 20.',
        422,
        { table: 'Le numéro de table doit être un entier entre 1 et 20.' },
      );
    }
    if (commande.lignes.length === 0) {
      throw new ErreurApi('La commande doit contenir au moins un plat.', 422, {
        lignes: 'La commande doit contenir au moins un plat.',
      });
    }

    const lignes: LigneCommande[] = [];
    for (const ligne of commande.lignes) {
      if (!Number.isInteger(ligne.quantite) || ligne.quantite < 1) {
        throw new ErreurApi('Quantité invalide.', 422, {
          lignes: 'La quantité doit être un entier supérieur ou égal à 1.',
        });
      }

      const documentPlat = await trouverPlat(ligne.plat_id);
      if (!documentPlat) {
        throw new ErreurApi(`Plat ${ligne.plat_id} inconnu.`, 422, {
          lignes: `Plat ${ligne.plat_id} inconnu.`,
        });
      }

      const plat = convertirPlat(documentPlat.donnees, documentPlat.id, []);
      if (!plat.disponible) {
        throw new ErreurApi(`« ${plat.nom} » n'est plus disponible.`, 409);
      }

      const sousTotal = Number(plat.prix) * ligne.quantite;
      lignes.push({
        plat_id: plat.id,
        nom: plat.nom,
        quantite: ligne.quantite,
        prix_unitaire: plat.prix,
        sous_total: sousTotal.toFixed(2),
      });
    }

    const reference = doc(collection(db, 'commandes'));
    const donnees: Commande = {
      id: reference.id,
      table: commande.table,
      date: new Date().toISOString(),
      statut: 'en_attente',
      total: lignes.reduce((total, ligne) => total + Number(ligne.sous_total), 0).toFixed(2),
      lignes,
    };
    await setDoc(reference, donnees);
    return donnees;
  },

  async getCommandes(): Promise<Commande[]> {
    const resultats = await getDocs(collection(db, 'commandes'));
    return resultats.docs
      .map((commande) => convertirCommande(commande.data(), commande.id))
      .sort((a, b) => b.date.localeCompare(a.date));
  },
};
