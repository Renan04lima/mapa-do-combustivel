import { createRoute, type RootRoute } from "@tanstack/react-router";
import {
  Building2,
  TrendingUp,
  MapPin,
  Fuel,
  Search,
  Loader,
  AlertCircle,
  Database,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { client } from "@/lib/rpc";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export interface FetchGasStationsResult {
  gasStations: GasStation[];
  totalCount: number;
  message: string;
}

export interface GasStation {
  id: number;
  cnpj: string;
  name: string;
  brand?: string;
  address?: string;
  city: string;
  state: string;
  zipCode?: string;
  latitude: number | null;
  longitude: number | null;
  phone?: string;
  isActive: boolean;
  dataSource?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface FuelPricesResult {
  fuelPrices: FuelPrice[];
  totalCount: number;
  message: string;
}

export interface FuelPrice {
  id?: number;
  state: string;
  city: string | null;
  region: string | null;
  fuelType: string;
  averagePrice: number;
  minPrice: number | null;
  maxPrice: number | null;
  weekStart: string;
  weekEnd: string;
  dataSource: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface FuelTrendsResult {
  trends: TrendData[];
  summary: TrendSummary;
  message: string;
}

export interface TrendData {
  period: string;
  averagePrice: number;
  minPrice: number;
  maxPrice: number;
  priceChange?: number;
  percentChange?: number;
}

export interface TrendSummary {
  overallTrend: string;
  totalChange: number;
  totalPercentChange: number;
}
// Hook para buscar postos de combustível
const useFetchGasStations = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ uf, limit }: { uf?: string; limit?: number }) =>
      client.FETCH_GAS_STATIONS({ uf, limit }),
    onSuccess: (data: FetchGasStationsResult) => {
      toast.success(`${data.gasStations?.length || 0} postos encontrados!`);
      queryClient.invalidateQueries({ queryKey: ["fuel-data"] });
    },
    onError: () => {
      toast.error("Erro ao buscar postos");
    },
  });
};

// Hook para buscar preços semanais
const useGetWeeklyFuelPrices = () => {
  return useMutation({
    mutationFn: ({
      fuelType,
      state,
      limit,
    }: {
      fuelType: string;
      state?: string;
      limit?: number;
    }) => client.GET_WEEKLY_FUEL_PRICES({ fuelType, state, limit }),
    onSuccess: (data: FuelPricesResult) => {
      toast.success(
        `${data.fuelPrices?.length || 0} registros de preços encontrados!`
      );
    },
    onError: () => {
      toast.error("Erro ao consultar preços");
    },
  });
};

// Hook para importar dados de exemplo
const useImportWeeklyPrices = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ generateSample = true }: { generateSample?: boolean }) =>
      client.IMPORT_WEEKLY_PRICES({ generateSample }),
    onSuccess: (data: { imported: number; message: string }) => {
      toast.success(`${data.imported || 0} registros importados!`);
      queryClient.invalidateQueries({ queryKey: ["fuel-data"] });
    },
    onError: () => {
      toast.error("Erro ao importar dados");
    },
  });
};

// Hook para análise de tendências
const useGetFuelTrends = () => {
  return useMutation({
    mutationFn: ({
      fuelType,
      weeks,
      state,
    }: {
      fuelType: string;
      weeks?: number;
      state?: string;
    }) => client.GET_FUEL_TRENDS({ fuelType, weeks, state }),
    onSuccess: () => {
      toast.success("Análise de tendências concluída!");
    },
    onError: () => {
      toast.error("Erro ao analisar tendências");
    },
  });
};

// Hook para executar workflow de setup
const useSetupSystem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ generateSample = true }: { generateSample?: boolean }) =>
      client.startWorkflow("SETUP_SYSTEM", { generateSample }),
    onSuccess: (data: {
      success: boolean;
      message: string;
      imported?: number;
    }) => {
      if (data.success) {
        toast.success(
          `Sistema configurado! ${data.imported || 0} registros criados.`
        );
      } else {
        toast.error(data.message);
      }
      queryClient.invalidateQueries({ queryKey: ["fuel-data"] });
    },
    onError: () => {
      toast.error("Erro ao configurar sistema");
    },
  });
};

function FuelSystemPage() {
  const [uf, setUf] = useState("SP");
  const [fuelType, setFuelType] = useState("gasolina");
  const [limit, setLimit] = useState(20);

  const fetchStations = useFetchGasStations();
  const getWeeklyPrices = useGetWeeklyFuelPrices();
  const importPrices = useImportWeeklyPrices();
  const getFuelTrends = useGetFuelTrends();
  const setupSystem = useSetupSystem();

  const [stationsResult, setStationsResult] =
    useState<FetchGasStationsResult | null>(null);
  const [pricesResult, setPricesResult] = useState<FuelPricesResult | null>(
    null
  );
  const [trendsResult, setTrendsResult] = useState<FuelTrendsResult | null>(
    null
  );

  const handleFetchStations = async () => {
    try {
      const result = await fetchStations.mutateAsync({ uf, limit });
      setStationsResult(result);
    } catch (error) {
      console.error("Erro:", error);
    }
  };

  const handleGetPrices = async () => {
    try {
      const result = await getWeeklyPrices.mutateAsync({
        fuelType,
        state: uf,
        limit,
      });
      setPricesResult(result);
    } catch (error) {
      console.error("Erro:", error);
    }
  };

  const handleGetTrends = async () => {
    try {
      const result = (await getFuelTrends.mutateAsync({
        fuelType,
        weeks: 4,
        state: uf,
      })) as FuelTrendsResult;
      setTrendsResult(result);
    } catch (error) {
      console.error("Erro:", error);
    }
  };

  const handleImportData = () => {
    importPrices.mutate({ generateSample: true });
  };

  const handleSetupSystem = () => {
    setupSystem.mutate({ generateSample: true });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <Fuel className="h-16 w-16 text-purple-400" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-2">
            Mapa de Combustível
          </h1>
          <p className="text-slate-300 text-lg">
            Sistema integrado com dados da ANP (Agência Nacional do Petróleo)
          </p>
        </div>

        {/* Setup Section */}
        <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-xl p-6 mb-8">
          <h2 className="text-2xl font-semibold text-white mb-4 flex items-center gap-2">
            <Database className="h-6 w-6 text-blue-400" />
            Configuração do Sistema
          </h2>
          <div className="flex gap-4">
            <Button
              onClick={handleSetupSystem}
              disabled={setupSystem.isPending}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {setupSystem.isPending ? (
                <>
                  <Loader className="h-4 w-4 animate-spin mr-2" />
                  Configurando...
                </>
              ) : (
                <>
                  <Database className="h-4 w-4 mr-2" />
                  Configurar Sistema
                </>
              )}
            </Button>
            <Button
              onClick={handleImportData}
              disabled={importPrices.isPending}
              variant="outline"
              className="border-slate-600 text-slate-300 hover:bg-slate-700"
            >
              {importPrices.isPending ? (
                <>
                  <Loader className="h-4 w-4 animate-spin mr-2" />
                  Importando...
                </>
              ) : (
                <>
                  <Database className="h-4 w-4 mr-2" />
                  Importar Dados de Exemplo
                </>
              )}
            </Button>
          </div>
          <p className="text-sm text-slate-400 mt-2">
            Configure o sistema uma vez para criar os dados iniciais
          </p>
        </div>

        {/* Controls */}
        <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-xl p-6 mb-8">
          <h2 className="text-2xl font-semibold text-white mb-4 flex items-center gap-2">
            <Search className="h-6 w-6 text-green-400" />
            Consultas
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Estado (UF)
              </label>
              <select
                value={uf}
                onChange={(e) => setUf(e.target.value)}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="SP">São Paulo (SP)</option>
                <option value="RJ">Rio de Janeiro (RJ)</option>
                <option value="MG">Minas Gerais (MG)</option>
                <option value="RS">Rio Grande do Sul (RS)</option>
                <option value="PR">Paraná (PR)</option>
                <option value="SC">Santa Catarina (SC)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Tipo de Combustível
              </label>
              <select
                value={fuelType}
                onChange={(e) => setFuelType(e.target.value)}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="gasolina">Gasolina</option>
                <option value="etanol">Etanol</option>
                <option value="diesel">Diesel</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Limite de Resultados
              </label>
              <select
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-4">
            <Button
              onClick={handleFetchStations}
              disabled={fetchStations.isPending}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {fetchStations.isPending ? (
                <>
                  <Loader className="h-4 w-4 animate-spin mr-2" />
                  Buscando...
                </>
              ) : (
                <>
                  <Building2 className="h-4 w-4 mr-2" />
                  Buscar Postos
                </>
              )}
            </Button>

            <Button
              onClick={handleGetPrices}
              disabled={getWeeklyPrices.isPending}
              variant="outline"
              className="border-slate-600 text-slate-300 hover:bg-slate-700"
            >
              {getWeeklyPrices.isPending ? (
                <>
                  <Loader className="h-4 w-4 animate-spin mr-2" />
                  Consultando...
                </>
              ) : (
                <>
                  <Fuel className="h-4 w-4 mr-2" />
                  Consultar Preços
                </>
              )}
            </Button>

            <Button
              onClick={handleGetTrends}
              disabled={getFuelTrends.isPending}
              variant="outline"
              className="border-slate-600 text-slate-300 hover:bg-slate-700"
            >
              {getFuelTrends.isPending ? (
                <>
                  <Loader className="h-4 w-4 animate-spin mr-2" />
                  Analisando...
                </>
              ) : (
                <>
                  <TrendingUp className="h-4 w-4 mr-2" />
                  Analisar Tendências
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Results */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {/* Postos Result */}
          {stationsResult && (
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-xl p-6">
              <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <MapPin className="h-5 w-5 text-green-400" />
                Postos Encontrados ({stationsResult.gasStations?.length || 0})
              </h3>
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {stationsResult.gasStations
                  ?.slice(0, 5)
                  .map((station: GasStation, index: number) => (
                    <div key={index} className="bg-slate-700/50 rounded-lg p-3">
                      <h4 className="font-medium text-white text-sm">
                        {station.name}
                      </h4>
                      <p className="text-xs text-slate-300">
                        {station.address} - {station.city}, {station.state}
                      </p>
                      {station.brand && (
                        <p className="text-xs text-slate-400">
                          Bandeira: {station.brand}
                        </p>
                      )}
                      {station.latitude && station.longitude && (
                        <p className="text-xs text-slate-400">
                          Lat: {station.latitude}, Lng: {station.longitude}
                        </p>
                      )}
                    </div>
                  ))}
              </div>
              {stationsResult.gasStations?.length > 5 && (
                <p className="text-sm text-slate-400 mt-2">
                  E mais {stationsResult.gasStations.length - 5} postos...
                </p>
              )}
            </div>
          )}

          {/* Preços Result */}
          {pricesResult && (
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-xl p-6">
              <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <Fuel className="h-5 w-5 text-blue-400" />
                Preços ({pricesResult.fuelPrices?.length || 0})
              </h3>
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {pricesResult.fuelPrices
                  ?.slice(0, 10)
                  .map((price: FuelPrice, index: number) => (
                    <div key={index} className="bg-slate-700/50 rounded-lg p-3">
                      <div className="flex justify-between items-center">
                        <span className="text-white font-medium">
                          {price.fuelType}
                        </span>
                        <span className="text-green-400 font-bold">
                          R$ {price.averagePrice?.toFixed(2) || "0.00"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300">
                        {price.state} • {price.region || "N/A"}
                      </p>
                      <p className="text-xs text-slate-300">
                        {price.weekStart} a {price.weekEnd}
                      </p>
                      {price.minPrice && price.maxPrice && (
                        <p className="text-xs text-slate-400">
                          Min: R$ {price.minPrice.toFixed(2)} | Max: R${" "}
                          {price.maxPrice.toFixed(2)}
                        </p>
                      )}
                    </div>
                  ))}
              </div>
              <div className="mt-4 pt-4 border-t border-slate-600">
                <p className="text-sm text-slate-300">
                  Total de registros: {pricesResult.totalCount}
                </p>
              </div>
            </div>
          )}

          {/* Tendências Result */}
          {trendsResult && (
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-xl p-6">
              <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-purple-400" />
                Análise de Tendências
              </h3>
              <div className="space-y-4">
                {trendsResult.trends?.map((trend: TrendData, index: number) => (
                  <div key={index} className="bg-slate-700/50 rounded-lg p-3">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-white font-medium">
                        {trend.period}
                      </span>
                      <span
                        className={`font-bold ${
                          (trend.percentChange || 0) > 0
                            ? "text-red-400"
                            : (trend.percentChange || 0) < 0
                              ? "text-green-400"
                              : "text-slate-400"
                        }`}
                      >
                        {(trend.percentChange || 0) > 0 ? "+" : ""}
                        {trend.percentChange?.toFixed(2) || "0.00"}%
                      </span>
                    </div>
                    <div className="text-xs text-slate-300">
                      Média: R$ {trend.averagePrice?.toFixed(2)}
                    </div>
                    <div className="text-xs text-slate-400">
                      Min: R$ {trend.minPrice?.toFixed(2)} | Max: R${" "}
                      {trend.maxPrice?.toFixed(2)}
                    </div>
                    {trend.priceChange && (
                      <div className="text-xs text-slate-400">
                        Variação: R$ {trend.priceChange.toFixed(3)}
                      </div>
                    )}
                  </div>
                ))}
                {trendsResult.summary && (
                  <div className="mt-4 pt-4 border-t border-slate-600">
                    <p className="text-sm text-slate-300">
                      Tendência geral:{" "}
                      <span
                        className={`font-medium ${
                          trendsResult.summary.overallTrend === "alta"
                            ? "text-red-400"
                            : trendsResult.summary.overallTrend === "baixa"
                              ? "text-green-400"
                              : "text-slate-400"
                        }`}
                      >
                        {trendsResult.summary.overallTrend}
                      </span>
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Variação total:{" "}
                      {trendsResult.summary.totalPercentChange.toFixed(2)}%
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Info Footer */}
        <div className="mt-8 bg-slate-800/30 backdrop-blur border border-slate-700 rounded-xl p-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-yellow-400 mt-0.5" />
            <div>
              <h3 className="text-lg font-medium text-white mb-2">
                Informações do Sistema
              </h3>
              <div className="text-sm text-slate-300 space-y-1">
                <p>• Dados integrados com a API oficial da ANP</p>
                <p>• Sistema configurado com 6 ferramentas funcionais</p>
                <p>• Workflow de setup disponível para configuração inicial</p>
                <p>• Todos os dados são salvos localmente no SQLite</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function FuelRoute(rootRoute: RootRoute) {
  return createRoute({
    getParentRoute: () => rootRoute,
    path: "/fuel",
    component: FuelSystemPage,
  });
}
