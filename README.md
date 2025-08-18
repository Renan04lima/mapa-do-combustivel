# 🚗⛽ Mapa de Combustível - Sistema ANP

Sistema completo para consulta e análise de dados de combustível integrado com a API oficial da **ANP (Agência Nacional do Petróleo, Gás Natural e Biocombustíveis)**. Desenvolvido com **Deco MCP (Model Context Protocol)** e interface moderna em React.

## 📋 Sobre o Projeto

O **Mapa de Combustível** é uma plataforma que permite:

- ✅ Consultar postos de combustível por estado
- ✅ Analisar preços de combustíveis (gasolina, etanol, diesel, GNV)
- ✅ Visualizar tendências de preços por período
- ✅ Importar e gerenciar dados históricos
- ✅ Interface web moderna e intuitiva
- ✅ Integração completa com dados reais da ANP

## 🎯 Funcionalidades Principais

### 🛠️ **6 Tools Funcionais**

1. **`FETCH_GAS_STATIONS`** - Busca postos por UF na API real da ANP
2. **`GET_WEEKLY_FUEL_PRICES`** - Consulta preços semanais salvos no banco
3. **`IMPORT_WEEKLY_PRICES`** - Importa dados de exemplo para o sistema
4. **`GET_FUEL_TRENDS`** - Analisa tendências de preços por período
5. **`FETCH_ANP_STATIONS`** - Versão otimizada da busca da ANP
6. **`FETCH_GAS_STATIONS_TEST`** - Dados simulados para testes

### 🔄 **Workflows Configuráveis**

- **`SETUP_SYSTEM`** - Configuração inicial do sistema com dados de exemplo

### 🖥️ **Interface Web Completa**

- Dashboard com todas as funcionalidades
- Filtros por estado, combustível e limite de resultados
- Visualização de resultados em tempo real
- Sistema de autenticação OAuth integrado

## 🚀 Como Executar

### Pré-requisitos

⚠️ **Atenção**: O projeto requer **macOS 13.5.0+** devido ao Cloudflare Workers runtime. Em versões anteriores, será necessário usar Docker/DevContainer.

- **Node.js** ≥22.0.0
- **Deco CLI**: `npm i -g deco-cli`

### 1. Instalação

```bash
# Clone o repositório
git clone <seu-repositorio>
cd mapa-do-combustivel

# Instale as dependências
npm install
```

### 2. Configuração do Banco de Dados

```bash
# Entre no diretório do servidor
cd server

# Gere as migrações do banco
npm run db:generate
```

### 3. Executar o Projeto

#### Opção A: Servidor Completo (Requer macOS 13.5.0+)

```bash
# Inicie o servidor MCP com interface web
cd server
npm run dev

# Acesse: http://localhost:8787
```

#### Opção B: Apenas Interface Web (Desenvolvimento)

```bash
# Em um terminal, inicie o servidor
cd server
npm run dev

# Em outro terminal, inicie apenas o frontend
cd view
npm run dev

# Interface: http://localhost:5173
# API: http://localhost:8787
```

### 4. Configuração Inicial

1. **Acesse a interface web**
2. **Clique em "Configurar Sistema"** para criar dados iniciais
3. **Teste as consultas** usando os filtros disponíveis

## 📊 Como Usar

### Interface Web

1. **Configuração**: Execute o workflow `SETUP_SYSTEM` uma vez
2. **Consultas**: Use os filtros para selecionar estado, combustível e limite
3. **Resultados**: Visualize postos, preços e tendências em tempo real

### API/Tools Diretas

```typescript
// Buscar postos em São Paulo
await client.FETCH_GAS_STATIONS({ uf: "SP", limit: 20 });

// Consultar preços de gasolina
await client.GET_WEEKLY_FUEL_PRICES({
  fuelType: "gasolina",
  state: "SP",
});

// Analisar tendências
await client.GET_FUEL_TRENDS({
  fuelType: "etanol",
  weeks: 4,
  state: "RJ",
});
```

## 🏗️ Arquitetura

```
├── server/              # MCP Server (Cloudflare Workers + Deco)
│   ├── main.ts         # Entry point
│   ├── tools.ts        # 6 ferramentas ANP funcionais
│   ├── workflows.ts    # Workflow de setup
│   ├── views.ts        # Registro das views no dashboard
│   ├── schema.ts       # Schema do banco SQLite
│   ├── db.ts          # Conexão com banco de dados
│   └── drizzle/       # Migrações do banco
│
└── view/               # Frontend React (Vite + Tailwind)
    ├── src/routes/
    │   ├── home.tsx   # Página inicial
    │   ├── fuel.tsx   # Sistema completo de combustível
    │   └── profile.tsx # Perfil do usuário
    ├── src/lib/
    │   └── rpc.ts     # Cliente RPC tipado
    └── src/components/ # Componentes UI (shadcn/ui)
```

## 🛢️ Banco de Dados

### Tabelas Principais

**`fuel_prices`** - Preços de combustível

- `state`, `region`, `fuel_type`
- `average_price`, `min_price`, `max_price`
- `week_start`, `week_end`, `data_source`

**`gas_stations`** - Postos de combustível

- `cnpj`, `name`, `brand`, `address`
- `city`, `state`, `latitude`, `longitude`
- `is_active`, `data_source`

## ⚠️ Limitações Conhecidas

### Técnicas

- **macOS < 13.5.0**: Cloudflare Workers não funciona nativamente
- **SQLite Local**: Dados não persistem entre deployments
- **Rate Limiting**: API da ANP pode ter limitações de requisições

### Funcionais

- **Dados Históricos**: Limitados aos dados importados
- **Cobertura Geográfica**: Dependente da disponibilidade da API ANP
- **Tempo Real**: Preços não atualizados automaticamente

### Interface

- **Mobile**: Interface otimizada para desktop
- **Acessibilidade**: Melhorias necessárias para WCAG

## 🚧 Roadmap - Funcionalidades Futuras

### 📈 **Análises Avançadas**

- [ ] Gráficos interativos de preços (Chart.js/D3)
- [ ] Comparativo entre regiões/estados
- [ ] Previsão de preços com ML
- [ ] Alertas de variação de preços

### 🗺️ **Mapas e Geolocalização**

- [ ] Mapa interativo com postos (Google Maps/Mapbox)
- [ ] Busca por proximidade (GPS)
- [ ] Rotas até o posto mais barato
- [ ] Filtros por bandeira/serviços

### � **Dashboard Executivo**

- [ ] KPIs e métricas consolidadas
- [ ] Relatórios em PDF/Excel
- [ ] Dashboards personalizáveis
- [ ] Sistema de notificações

### 🔄 **Automação e Integração**

- [ ] Sincronização automática com ANP
- [ ] Workflow de monitoramento de preços
- [ ] API webhooks para terceiros
- [ ] Integração com sistema de pagamento

### 🎨 **Melhorias de UX**

- [ ] Interface mobile responsiva
- [ ] PWA (Progressive Web App)
- [ ] Tema escuro/claro
- [ ] Acessibilidade (WCAG 2.1)

### 🛡️ **Segurança e Performance**

- [ ] Rate limiting inteligente
- [ ] Cache avançado (Redis)
- [ ] Banco de dados em produção (PostgreSQL)
- [ ] Monitoramento e logs

### 🤖 **IA e Machine Learning**

- [ ] Chat bot para consultas
- [ ] Recomendações inteligentes
- [ ] Detecção de anomalias nos preços
- [ ] Análise preditiva

## 🛠️ Desenvolvimento

### Estrutura de Comandos

```bash
# Desenvolvimento
npm run dev              # Servidor completo
npm run gen              # Gerar tipos
npm run db:generate      # Migração do banco

# Frontend isolado
cd view && npm run dev   # Apenas interface

# Produção
npm run deploy           # Deploy no Cloudflare
```

### Adicionando Novas Features

1. **Tools**: Adicione em `server/tools.ts`
2. **Workflows**: Configure em `server/workflows.ts`
3. **Views**: Registre em `server/views.ts`
4. **Frontend**: Implemente em `view/src/routes/`

## � Licença

Este projeto está sob a licença MIT. Veja o arquivo `LICENSE` para mais detalhes.

## 🤝 Contribuição

Contribuições são bem-vindas! Sinta-se à vontade para:

1. Fazer fork do projeto
2. Criar uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abrir um Pull Request

## 📞 Contato

Para dúvidas, sugestões ou colaborações:

- **Issues**: Use o sistema de issues do GitHub
- **Documentação**: [Deco Platform](https://docs.deco.page)
- **ANP**: [Dados Abertos ANP](https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos)

---

**🚀 Sistema completo e funcional para análise do mercado de combustíveis brasileiro!**
