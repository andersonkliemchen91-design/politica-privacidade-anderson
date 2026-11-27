# WhatsApp Webhook Receiver

Endpoint Node.js/Express para a WhatsApp Cloud API.

## Rotas
- `GET /`: status do serviço
- `GET /health`: health check do Render
- `GET /webhook`: verificação do callback pela Meta
- `POST /webhook`: recebimento de eventos enviados pela Meta

## Variáveis de ambiente no Render
- `WHATSAPP_VERIFY_TOKEN`: segredo criado por você e informado também na configuração de webhook da Meta.
- `META_APP_SECRET`: App Secret do aplicativo Meta (reservado para validação de assinatura, a implementar antes de processar dados sensíveis).

O endpoint atual registra eventos nos logs do Render. Não armazena contatos nem envia mensagens. Antes de usar em produção com dados de clientes, implementar validação da assinatura X-Hub-Signature-256 usando META_APP_SECRET, persistência segura, controle de acesso e política de retenção.
