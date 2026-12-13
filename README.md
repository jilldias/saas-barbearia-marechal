# 💈 Barbearia Marechal

### Sistema web de gestão para barbearias

<p align="justify">
A <strong>Barbearia Marechal</strong> é uma aplicação web desenvolvida para digitalizar e centralizar os processos de uma barbearia, integrando a experiência dos clientes a ferramentas de gerenciamento administrativo. O projeto contempla uma aplicação funcional, com frontend, backend integrado, banco de dados e autenticação. Aguarda implantação definitiva e obtenção e configuração de um domínio próprio.
</p>

<p align="justify">
O desenvolvimento teve como um dos principais objetivos a prática de uma abordagem de <strong>Vibe Coding</strong>, utilizando inteligência artificial como ferramenta de apoio durante o processo de construção do software, desde a implementação das funcionalidades até a integração dos serviços e o deploy da aplicação.
</p>

<p align="justify">
Além do aspecto técnico, o sistema foi desenvolvido considerando a operação de uma barbearia real, utilizando dados reais do estabelecimento como referência para aproximar a aplicação de um cenário concreto de utilização.
</p>

---

## 🎯 Problema e solução

<p align="justify">
A administração de uma barbearia envolve diferentes atividades, como agendamentos, atendimento aos clientes, gerenciamento de serviços, controle de produtos e acompanhamento das operações comerciais. Quando essas atividades são realizadas de maneira descentralizada, o gerenciamento das informações pode se tornar complexo e consumir tempo operacional.
</p>

<p align="justify">
A Barbearia Marechal propõe centralizar essas atividades em uma única plataforma, proporcionando aos clientes uma experiência digital de atendimento e ao responsável pelo estabelecimento ferramentas para administrar as operações do negócio.
</p>

## ⚙️ Funcionalidades

### 👤 Área do cliente

- Apresentação da barbearia.
- Consulta de serviços disponíveis.
- Agendamento online.
- Catálogo de produtos.
- Apresentação do portfólio da barbearia.
- Interface responsiva.

### 🔐 Painel administrativo

- Dashboard com visão geral da operação.
- Gerenciamento de agendamentos.
- Cadastro e gerenciamento de clientes.
- Gerenciamento de serviços.
- Gerenciamento de produtos e estoque.
- Administração de pedidos e vendas.
- Visualização de informações comerciais.

---

## 🚀 Implantação

### Aplicação pública

<p align="justify">
A aplicação aguarda implantação definitiva e configuração de um domínio próprio.
</p>

<p align="center">
  <a href="https://barbearia-marechal.acaciojillian.workers.dev/">
    <strong>🌐 ACESSAR BARBEARIA MARECHAL</strong>
  </a>
</p>

### Painel administrativo

<p align="justify">
O painel administrativo possui acesso restrito. Para demonstrar sua interface e organização, apresentamos abaixo uma captura de tela com a visão geral do dashboard.
</p>

<p align="center">
  <img src="public/assets/visao-geral.png" alt="Visão geral do dashboard administrativo da Barbearia Marechal" width="100%">
</p>

<p align="center">
  <em>Visão geral do painel administrativo.</em>
</p>

---

## 🧰 Tecnologias utilizadas

| Tecnologia | Aplicação | Justificativa |
|---|---|---|
| **React 19** | Interface de usuário | Construção de interfaces componentizadas e reutilizáveis. |
| **TypeScript** | Tipagem estática | Maior previsibilidade e confiabilidade no desenvolvimento. |
| **Vite** | Desenvolvimento e build | Agilidade no desenvolvimento e otimização para produção. |
| **Tailwind CSS** | Estilização | Criação de interfaces responsivas e consistentes. |
| **Supabase** | Backend como serviço (BaaS) | Integração dos serviços de backend e comunicação com os dados. |
| **PostgreSQL** | Banco de dados | Persistência relacional e organização das informações. |
| **Supabase Auth** | Autenticação | Gerenciamento de usuários e controle de acesso. |
| **Supabase Storage** | Armazenamento | Gerenciamento de imagens e arquivos da aplicação. |

## 🏗️ Arquitetura e integração

<p align="justify">
A aplicação utiliza React e TypeScript no frontend, integrados aos serviços disponibilizados pelo Supabase. A área pública e o painel administrativo compartilham a mesma infraestrutura de backend e banco de dados, respeitando as permissões de acesso estabelecidas.
</p>

A arquitetura contempla:

- **Frontend:** interfaces pública e administrativa desenvolvidas com React e TypeScript.
- **Organização:** monólito modular no frontend, separado por aplicação, domínios funcionais e recursos compartilhados.
- **Backend:** serviços do Supabase para operações e integração com os dados.
- **Banco de dados:** PostgreSQL para persistência das informações.
- **Autenticação:** Supabase Auth para gerenciamento de usuários.
- **Segurança:** Row Level Security (RLS) para políticas de controle de acesso aos dados.
- **Armazenamento:** Supabase Storage para imagens e arquivos.
- **Operações transacionais:** RPCs existentes no PostgreSQL para regras que precisam ser executadas no banco.

### Organização do frontend

```text
src/
├── app/                 # Composição das rotas
├── modules/             # Área pública e domínios administrativos
│   ├── appointments/
│   ├── customers/
│   ├── dashboard/
│   ├── finance/
│   ├── inventory/
│   ├── orders/
│   ├── portfolio/
│   ├── products/
│   ├── public-site/
│   ├── reports/
│   ├── sales/
│   ├── services/
│   └── settings/
├── shared/              # Tipos, formatação e componentes compartilhados
├── lib/                 # Cliente Supabase único e integração com Storage
├── App.tsx
└── main.tsx
```

`src/app/routes.tsx` mantém as rotas públicas e administrativas. Os componentes de cada domínio ficam próximos ao módulo correspondente; a composição administrativa reutiliza esses componentes e preserva as operações atuais do Supabase. As migrations existentes são mantidas como histórico do banco e não são alteradas pela reorganização do frontend.

## 🤖 Desenvolvimento com Vibe Coding

<p align="justify">
Um dos objetivos centrais do projeto foi explorar uma abordagem de desenvolvimento com <strong>Vibe Coding</strong>, incorporando inteligência artificial ao fluxo de engenharia de software. A proposta foi utilizar ferramentas de IA como apoio à construção e evolução de uma aplicação completa, indo além da geração de interfaces visuais.
</p>

<p align="justify">
O foco esteve na aplicação prática de conhecimentos relacionados à construção de interfaces, integração com serviços de backend, persistência de dados, autenticação e publicação de software.
</p>

<p align="justify">
Essa experiência permitiu explorar um fluxo de desenvolvimento no qual a inteligência artificial atua como ferramenta de produtividade, enquanto a construção de uma aplicação funcional e integrada permanece como objetivo principal.
</p>

## 📌 Contexto do projeto

<p align="justify">
A Barbearia Marechal foi desenvolvida considerando as necessidades de uma barbearia em funcionamento, utilizando dados reais do estabelecimento como referência para a construção e validação da solução. Essa abordagem aproxima o projeto de um contexto real de negócio, permitindo trabalhar com necessidades operacionais concretas. O projeto esta recebendo dados reais do cliente.
</p>

<p align="justify">
Por envolver informações reais, os dados pessoais e operacionais devem ser tratados com os cuidados de privacidade e segurança adequados.
</p>

---

## 👨‍💻 Desenvolvedor

**Jillian Dias**

Desenvolvimento de software | Integração de sistemas

- GitHub: [@jilldias](https://github.com/jilldias)
- Aplicação: [Barbearia Marechal](https://barbearia-marechal.acaciojillian.workers.dev/)

---
