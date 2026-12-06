export interface LaokaIngredient {
  id: string;
  laokaId: string;
  name: string;
  price: number;
}

export interface Laoka {
  id: string;
  name: string;
  date: string;
  favorite: boolean;
  ingredients: LaokaIngredient[];
  total: number;
}

export interface LaokaIngredientInput {
  name: string;
  price: number;
}

export interface LaokaInput {
  name: string;
  date: string;
  ingredients: LaokaIngredientInput[];
}
