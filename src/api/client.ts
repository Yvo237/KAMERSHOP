import { supabase } from "../lib/supabase";
import type { Order, Product } from "../data/types";

export const api = {
  products: {
    async list(): Promise<Product[]> {
      return supabase.db.products.list();
    },
    async create(p: Omit<Product, "id" | "createdAt">) {
      return supabase.db.products.create(p);
    },
    async update(id: string, patch: Partial<Product>) {
      return supabase.db.products.update(id, patch);
    },
    async remove(id: string) {
      return supabase.db.products.remove(id);
    },
  },
  orders: {
    async list(): Promise<Order[]> {
      return supabase.db.orders.list();
    },
  },
};
