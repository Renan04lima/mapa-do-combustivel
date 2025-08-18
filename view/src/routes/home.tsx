import { createRoute, Link, type RootRoute } from "@tanstack/react-router";
import {
  LogIn,
  User,
  Fuel,
  Database,
  TrendingUp,
  MapPin,
  Building2,
  BarChart3,
} from "lucide-react";
import { useOptionalUser } from "@/lib/hooks";
import { Button } from "@/components/ui/button";

function FuelSystemFeatures() {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold text-white mb-6">
        Sistema de Mapa de Combustível
      </h2>

      <div className="grid gap-4">
        <div className="bg-slate-800 border border-slate-700 rounded-lg p-4">
          <div className="flex items-center gap-3 mb-2">
            <Database className="h-5 w-5 text-blue-400" />
            <h3 className="text-lg font-medium text-white">Dados da ANP</h3>
          </div>
          <p className="text-sm text-slate-300">
            Integração direta com a API oficial da Agência Nacional do Petróleo
          </p>
        </div>

        <div className="bg-slate-800 border border-slate-700 rounded-lg p-4">
          <div className="flex items-center gap-3 mb-2">
            <MapPin className="h-5 w-5 text-green-400" />
            <h3 className="text-lg font-medium text-white">Busca de Postos</h3>
          </div>
          <p className="text-sm text-slate-300">
            Encontre postos de combustível por estado com dados reais
          </p>
        </div>

        <div className="bg-slate-800 border border-slate-700 rounded-lg p-4">
          <div className="flex items-center gap-3 mb-2">
            <BarChart3 className="h-5 w-5 text-purple-400" />
            <h3 className="text-lg font-medium text-white">
              Análise de Preços
            </h3>
          </div>
          <p className="text-sm text-slate-300">
            Consulte preços semanais e analise tendências de mercado
          </p>
        </div>

        <div className="bg-slate-800 border border-slate-700 rounded-lg p-4">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="h-5 w-5 text-orange-400" />
            <h3 className="text-lg font-medium text-white">
              6 Tools Funcionais
            </h3>
          </div>
          <p className="text-sm text-slate-300">
            FETCH_GAS_STATIONS • GET_WEEKLY_FUEL_PRICES • IMPORT_WEEKLY_PRICES •
            GET_FUEL_TRENDS
          </p>
        </div>
      </div>

      <div className="text-center pt-6">
        <Button
          asChild
          size="lg"
          className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-8 py-3 text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-200"
        >
          <Link to="/fuel" className="inline-flex items-center gap-3">
            <Building2 className="h-5 w-5" />
            Acessar Sistema de Combustível
          </Link>
        </Button>
      </div>
    </div>
  );
}

function UserSection() {
  const user = useOptionalUser();

  if (user.data) {
    return (
      <div className="space-y-4">
        <h2 className="text-lg font-medium text-white">
          Bem-vindo, {user.data.name || "Usuário"}!
        </h2>
        <div className="bg-slate-800 border border-slate-700 rounded-lg p-6 text-center space-y-4">
          <div className="w-16 h-16 bg-slate-700 rounded-full flex items-center justify-center mx-auto">
            <User className="h-8 w-8 text-slate-400" />
          </div>
          <div>
            <p className="text-white font-medium">
              {user.data.name || "Usuário Logado"}
            </p>
            <p className="text-sm text-slate-400">
              {user.data.email || "usuário@exemplo.com"}
            </p>
          </div>
          <div className="flex gap-3 justify-center">
            <Button
              asChild
              size="sm"
              variant="outline"
              className="border-slate-600 text-slate-300 hover:bg-slate-700 hover:text-white"
            >
              <Link to="/profile" className="inline-flex items-center gap-2">
                <User className="w-4 h-4" />
                Ver Perfil
              </Link>
            </Button>
            <Button
              asChild
              size="sm"
              variant="outline"
              className="border-slate-600 text-slate-300 hover:bg-slate-700 hover:text-white"
            >
              <a
                href="/oauth/logout"
                className="inline-flex items-center gap-2"
              >
                <LogIn className="w-4 h-4 rotate-180" />
                Logout
              </a>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium text-white">Acesso do Usuário</h2>
      <div className="bg-slate-800 border border-slate-700 rounded-lg p-6 text-center space-y-4">
        <div className="w-16 h-16 bg-slate-700 rounded-full flex items-center justify-center mx-auto">
          <User className="h-8 w-8 text-slate-400" />
        </div>
        <div>
          <h3 className="text-white font-medium mb-2">Fazer Login</h3>
          <p className="text-sm text-slate-400 mb-4">
            Entre para acessar recursos personalizados e salvar suas consultas
          </p>
        </div>
        <Button
          asChild
          size="sm"
          className="bg-slate-700 text-slate-200 hover:bg-slate-600 hover:text-white border-slate-600"
        >
          <a href="/oauth/start" className="inline-flex items-center gap-2">
            <LogIn className="w-4 h-4" />
            Entrar
          </a>
        </Button>
      </div>
    </div>
  );
}

function HomePage() {
  const user = useOptionalUser();

  return (
    <div className="bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 min-h-screen">
      <div className="container mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-12">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
              <Fuel className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">
                Mapa de Combustível
              </h1>
              <p className="text-sm text-slate-400">
                Sistema integrado com dados da ANP
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              asChild
              size="sm"
              className="bg-purple-600 text-white hover:bg-purple-700"
            >
              <Link to="/fuel" className="inline-flex items-center gap-2">
                <Fuel className="w-4 h-4" />
                Sistema
              </Link>
            </Button>

            {user.data && (
              <Button
                asChild
                size="sm"
                variant="outline"
                className="bg-transparent border-slate-600 text-slate-300 hover:bg-slate-700 hover:text-white"
              >
                <Link to="/profile" className="inline-flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Perfil
                </Link>
              </Button>
            )}

            {!user.data && (
              <Button
                asChild
                size="sm"
                className="bg-slate-700 text-slate-200 hover:bg-slate-600 hover:text-white border-slate-600"
              >
                <a
                  href="/oauth/start"
                  className="inline-flex items-center gap-2"
                >
                  <LogIn className="w-4 h-4" />
                  Login
                </a>
              </Button>
            )}
          </div>
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left Column - Sistema Features (2/3) */}
          <div className="lg:col-span-2">
            <FuelSystemFeatures />
          </div>

          {/* Right Column - User Section (1/3) */}
          <div>
            <UserSection />
          </div>
        </div>

        {/* Footer */}
        <div className="mt-12 pt-8 border-t border-slate-700 text-center">
          <div className="space-y-2">
            <p className="text-sm text-slate-400">
              Sistema de Mapa de Combustível com integração da ANP
            </p>
            <div className="flex items-center justify-center gap-4 text-xs text-slate-500">
              <span>✓ 6 Tools Funcionais</span>
              <span>•</span>
              <span>✓ Workflows Configuráveis</span>
              <span>•</span>
              <span>✓ Dados Reais da ANP</span>
              <span>•</span>
              <span>✓ Interface Moderna</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default (parentRoute: RootRoute) =>
  createRoute({
    path: "/",
    component: HomePage,
    getParentRoute: () => parentRoute,
  });
