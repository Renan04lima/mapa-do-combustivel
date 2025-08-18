/**
 * This file is used to define the schema for the database.
 *
 * After making changes to this file, run `npm run db:generate` to generate the migration file.
 * Then, by just using the app, the migration is lazily ensured at runtime.
 */
import {
  integer,
  sqliteTable,
  text,
  real,
} from "@deco/workers-runtime/drizzle";

export const todosTable = sqliteTable("todos", {
  id: integer("id").primaryKey(),
  title: text("title"),
  completed: integer("completed").default(0),
});

// Tabela para armazenar dados de preços de combustível da ANP
export const fuelPricesTable = sqliteTable("fuel_prices", {
  id: integer("id").primaryKey(),
  state: text("state").notNull(), // Estado (UF)
  city: text("city"), // Município (opcional)
  region: text("region"), // Região
  fuelType: text("fuel_type").notNull(), // Tipo de combustível (gasolina, etanol, diesel, etc.)
  averagePrice: real("average_price").notNull(), // Preço médio
  minPrice: real("min_price"), // Preço mínimo
  maxPrice: real("max_price"), // Preço máximo
  weekStart: text("week_start").notNull(), // Data de início da semana (YYYY-MM-DD)
  weekEnd: text("week_end").notNull(), // Data de fim da semana (YYYY-MM-DD)
  dataSource: text("data_source").default("ANP"), // Fonte dos dados
  createdAt: text("created_at").default("CURRENT_TIMESTAMP"), // Data de criação do registro
  updatedAt: text("updated_at").default("CURRENT_TIMESTAMP"), // Data de atualização do registro
});

// Tabela para armazenar informações de postos de combustível
export const gasStationsTable = sqliteTable("gas_stations", {
  id: integer("id").primaryKey(),
  cnpj: text("cnpj").notNull().unique(), // CNPJ do posto
  name: text("name").notNull(), // Nome/Razão social
  brand: text("brand"), // Bandeira do posto
  address: text("address"), // Endereço completo
  city: text("city").notNull(), // Município
  state: text("state").notNull(), // Estado (UF)
  zipCode: text("zip_code"), // CEP
  latitude: real("latitude"), // Latitude
  longitude: real("longitude"), // Longitude
  phone: text("phone"), // Telefone
  isActive: integer("is_active").default(1), // Status ativo
  dataSource: text("data_source").default("ANP"), // Fonte dos dados
  createdAt: text("created_at").default("CURRENT_TIMESTAMP"),
  updatedAt: text("updated_at").default("CURRENT_TIMESTAMP"),
});
