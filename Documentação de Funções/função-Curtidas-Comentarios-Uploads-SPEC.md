# função-Curtidas-Comentarios-Uploads-SPEC

## 1. Resumo da Solicitação
"Implemente o @[docs]" — Fase 4 (engajamento social e uploads).

## 2. O que foi Implementado
- `PUT|DELETE /api/ranks/{id}/likes` idempotentes; `LikesCount` recalculado na transação.
- Comentários: listagem, criação, edição (autor) e soft-delete (autor ou criador do Rank).
- `POST /api/uploads`: `multipart/form-data` (`file`), valida extensão **e** magic bytes (jpg/jpeg/png/webp), limite configurável (5 MB), salva em `wwwroot/uploads/{yyyy}/{MM}/{guid}.{ext}`, retorna `201` (`400` vazio/acima do limite, `415` extensão/assinatura inválida). Servido por `UseStaticFiles`.
- Campos de imagem aceitam URL http(s) ou `/uploads/...` (`ImageUrlAttribute`).

## 3. Arquivos e Componentes por Camada
- **Controllers:** `RankLikesController`, `RankCommentsController`, `UploadsController`.
- **Services:** `RankLikeService`, `RankCommentService`, `UploadService`.
- **Repositories:** `RankLikeRepository`, `RankCommentRepository`.
- **Testes:** `Integration/PermissionsAndEngagementTests`, `UploadTests`.

## 4. Histórico de Atualizações
- Entrega inicial.
