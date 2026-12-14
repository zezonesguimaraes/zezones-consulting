# Zézones Consulting — módulo cautelar v1 (prévia técnica)

A integração acrescenta apenas um botão ao menu já existente em `login/index.html`. O módulo isolado em `login/cautelar/index.html` usa o cliente autenticado do painel. Não substitui os fluxos de estoque, anúncios, catálogo, autenticação ou publicação.

## Teste de interface
- Acesse `/login/cautelar/?demo=1` em uma publicação de teste desta branch. A demonstração usa memória temporária e não envia dados ao Supabase. Use dados fictícios.
- Sem modo de demonstração, a rota exige acesso por meio do painel e sessão autenticada.
- Teste criação de vistoria, checklist, mapa de pintura, fotos, salvamento de rascunho, retorno à lista e impressão da prévia.
- As consultas de histórico são preenchidas manualmente; nenhuma API externa é acionada.
- Não há emissão de laudo definitivo, assinatura eletrônica nem QR de autenticidade nesta versão.

## Banco (proposto, ainda não ativado)
`database/laudos_cautelares_v1.sql` cria uma tabela independente, com RLS por proprietário. Não altera tabelas atuais. Valide as políticas com duas contas distintas em um ambiente controlado antes de aplicar à produção. A importação lê somente veículos associados à conta autenticada.

As imagens da prévia são comprimidas para caber no rascunho. Para operação real, implementar armazenamento privado de originais, trilha de auditoria, controle de acesso e retenção. Definir critérios técnicos, termos e escopo de avaliação com o responsável antes da emissão e da consulta pública.

## Publicação
Esta branch não deve ser mesclada na produção até obter validação de interface, autenticação real, RLS e aprovação do modelo de laudo.
