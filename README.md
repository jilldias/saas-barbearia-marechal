# Barbearia Marechal

Sistema web para aproximar a experiência de agendamento dos clientes das ferramentas de gestão da Barbearia Marechal. O projeto reúne um site público e um painel administrativo integrado ao Supabase.

## Visão geral

A aplicação foi criada para centralizar rotinas que costumam ficar distribuídas entre conversas, agendas e controles separados: consulta de serviços, solicitação de horários, acompanhamento de clientes, catálogo de produtos e gestão das operações da barbearia.

O sistema está funcional e aguarda a implantação definitiva e a aquisição e configuração de um domínio próprio. Não há endereço público definitivo disponível neste momento.

## Funcionalidades

### Área pública

- Apresentação da barbearia, serviços, valores e duração cadastrados.
- Consulta de disponibilidade e solicitação de agendamento online.
- Portfólio de trabalhos com visualização ampliada das imagens.
- Catálogo de produtos disponíveis, carrinho e solicitação de pedido para retirada.
- Links de contato, localização e perfil do Instagram da barbearia.
- Layout responsivo para celular, tablet e desktop.

### Painel administrativo

- Acesso autenticado para administradores autorizados.
- Dashboard com agendamentos do dia, pagamentos recebidos no dia, clientes cadastrados e pedidos em aberto.
- Visualização do faturamento recebido nos últimos seis meses e dos agendamentos por status, calculada a partir dos registros carregados.
- Gestão de agenda e atualização de status dos agendamentos.
- Cadastro e manutenção de clientes, serviços e produtos.
- Controle de estoque e administração de pedidos.
- Registro manual de serviços e vendas.
- Gestão do portfólio, horários de funcionamento e configurações do estabelecimento.
- Resumos financeiros e relatórios de serviços agendados e estoque baixo.

Os indicadores financeiros representam pagamentos registrados e confirmados; agendamentos não são tratados automaticamente como receita.

## Tecnologias

- **React 19** e **TypeScript** para as interfaces e a lógica de apresentação.
- **Vite** para desenvolvimento e compilação.
- **Tailwind CSS** para os estilos responsivos.
- **Lucide React** para ícones.
- **Recharts** para gráficos do dashboard.
- **Supabase JS** para comunicação com os serviços Supabase.
- **Supabase Auth** para autenticação administrativa.
- **Supabase Storage** para imagens e arquivos de mídia.
- **PostgreSQL**, **Row Level Security (RLS)** e funções **RPC** para persistência, controle de acesso e operações transacionais.

## Arquitetura

O frontend é organizado como um monólito modular em React. As rotas ficam em `src/app`; os módulos agrupam a interface pública e as áreas administrativas por domínio; `src/shared` concentra tipos, formatação e componentes comuns; e `src/lib` contém o cliente Supabase e as operações de Storage.

O cliente web acessa o Supabase usando a chave pública configurada para o frontend. As permissões de dados são aplicadas no banco pelas políticas RLS. Operações específicas, como criação de agendamentos e pedidos, atualização de status e lançamentos manuais, utilizam as funções RPC existentes. As migrations em `supabase/migrations` documentam a evolução do schema e das funções do banco.

```text
src/
├── app/                 # Rotas
├── modules/             # Site público e domínios administrativos
├── shared/              # Tipos, formatação e componentes compartilhados
└── lib/                 # Cliente Supabase e acesso a mídia

supabase/migrations/     # Histórico de schema, políticas e funções
public/assets/           # Identidade visual e materiais estáticos
```

## Processo de desenvolvimento

O projeto utiliza uma abordagem de **Vibe Coding**: ferramentas de inteligência artificial apoiam a exploração da base de código, o planejamento de interfaces, a implementação e a revisão técnica. A IA é usada como ferramenta de apoio ao desenvolvimento; as funcionalidades, integrações e decisões finais são conferidas em relação ao código e à arquitetura existentes.

## Estado do projeto

Aplicação funcional em fase de preparação para implantação definitiva. A publicação final depende da implantação e da configuração de um domínio próprio. Este repositório não inclui credenciais ou dados de acesso.

## Demonstração visual

O arquivo `public/assets/visao-geral.png` permanece no repositório, mas retrata uma versão anterior do painel e inclui dados de clientes. Para não apresentar uma captura desatualizada nem expor informações pessoais, ela não é exibida como demonstração da interface atual.

## Links

- Desenvolvedor: [Jillian Dias](https://github.com/jilldias)
- GitHub: [github.com/jilldias](https://github.com/jilldias)
- Instagram da barbearia: [@bm_marechal](https://www.instagram.com/bm_marechal/)
