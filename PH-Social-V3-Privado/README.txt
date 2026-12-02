PH SOCIAL V3 — PRIVADO / INSTALAÇÃO

Esta versão é uma evolução do PH Social V2. Não utiliza o servidor do Automatic Social.
Cada usuário tem login próprio, espaço de trabalho online, mídia privada e chave Zernio criptografada.
Nenhum cadastro público, cobrança ou assinatura dentro do PH Social.

1. SUPABASE (https://supabase.com/dashboard)
   Crie um projeto exclusivo para o PH Social.
   Authentication > Providers / Sign In: mantenha e-mail e senha habilitados e desative Allow new users to sign up (cadastro público). Confirme que não há outros provedores habilitados desnecessariamente.
   No SQL Editor, execute o conteúdo de setup.sql para criar as tabelas e o bucket privado.
   Em Authentication > Users, crie seu usuário administrador com e-mail e senha forte (mínimo 12 caracteres), marcando Auto Confirm User, se disponível.
   Volte ao SQL Editor: copie o último comando comentado de setup.sql, retire os dois hífens e troque SEU_EMAIL_AQUI pelo e-mail do usuário que acabou de criar. Execute. Confira que uma linha foi inserida.
   Acesse Project Settings > API / API Keys. Copie a URL do projeto, a chave anon (legada) e a chave service_role (legada). Use as chaves do MESMO projeto. Não compartilhe a chave service_role.

2. GITHUB DESKTOP + VERCEL
   Extraia o ZIP. Crie um repositório privado no GitHub Desktop e coloque nele as pastas api, lib, public, tests e os arquivos da raiz (inclusive vercel.json). Não coloque uma pasta extra envolvendo o projeto. Faça commit e publique o repositório como Private.
   Na Vercel importe esse repositório. Framework Preset: Other. Root Directory: raiz do projeto. Não configure comando de build; o arquivo vercel.json define a pasta de saída public. As funções API ficam em api/.
   Em Settings > Environment Variables, cadastre:
     SUPABASE_URL                 URL HTTPS do projeto (.supabase.co)
     SUPABASE_ANON_KEY            chave anon legada
     SUPABASE_SERVICE_ROLE_KEY    chave service_role legada (somente no servidor)
     PH_ENCRYPTION_KEY            64 caracteres hexadecimais aleatórios (32 bytes)
   Para gerar PH_ENCRYPTION_KEY usando PowerShell do Windows:
     $bytes = New-Object byte[] 32; $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create(); $rng.GetBytes($bytes); [BitConverter]::ToString($bytes).Replace('-','').ToLower()
   Guarde a chave de criptografia em local seguro. Não a troque sem planejar a migração das chaves Zernio existentes. Não coloque os valores no código, .env.example, GitHub ou chat.
   Configure as variáveis no ambiente Production e faça Deploy/Redeploy. Abra a URL HTTPS publicada. Não abra index.html diretamente: o login precisa do servidor.

3. CONVIDAR SEU AMIGO
   Entre com o usuário administrador. Abra Administração > Convidar amigo. Informe o e-mail dele e uma senha temporária forte e exclusiva, de no mínimo 12 caracteres. Entregue o link e a senha por canal privado. Não há envio automático de e-mail. O amigo precisa trocar a senha no primeiro login. Bloquear um membro revoga novas chamadas ao servidor; links de mídia já assinados podem durar até 5 minutos e agendamentos já enviados ao Zernio continuam lá. O administrador pode liberar o membro novamente. Não há cadastro público nem recuperação de senha automática; para recuperar acesso use o painel Supabase.

4. ZERNIO (https://zernio.com)
   Cada usuário usa uma conta Zernio independente e autoriza seus próprios perfis no provedor. Não compartilhe a mesma chave entre usuários: o escopo de redes e histórico depende da chave concedida pelo provedor.
   No PH Social, abra Contas sociais > Salvar / trocar chave. A chave é enviada por HTTPS ao próprio servidor e armazenada com AES-256-GCM. Ela nunca é devolvida ao navegador.
   Teste a conexão e consulte as redes. Agendar publicação real: selecione a conta, escreva a legenda, forneça uma URL HTTPS direta de mídia (se necessária), selecione data futura e confirme. Verifique o histórico. Não reenvie automaticamente após falhas ou timeout; consulte o provedor primeiro.

5. DADOS E LIMITAÇÕES
   A biblioteca privada usa Supabase Storage (até 50 MB por arquivo, sujeito ao plano) e os metadados são armazenados online. As URLs de visualização expiram em 5 minutos; recarregue a galeria para renovar. A biblioteca não entrega automaticamente seus arquivos privados ao Zernio: agendamentos reais ainda exigem URL HTTPS direta acessível ao provedor até a data do envio. Google Drive, métricas reais e execução automática de regras ainda não estão implementados. As regras e fila interna continuam sendo demonstrações, separadas das publicações reais. Não há importação automática de dados da V2. Backup JSON não inclui arquivos de mídia.
   Sessão dura até a expiração do token Supabase (normalmente 1h); entre novamente quando solicitado. Não há renovação automática. Não edite o mesmo espaço simultaneamente em vários dispositivos: último salvamento prevalece. Aguarde o indicador Salvo online antes de fechar a página. Usuários bloqueados devem fechar a página; novas requisições são recusadas.
   O código público da interface pode ser baixado por qualquer pessoa que tenha o link; os dados e APIs exigem sessão e membro ativo. Para proteger até a página pública de login, avalie proteção de deployment adicional na Vercel. Custos e cotas dos serviços dependem do plano e volume de uso.
   Testes: npm test executa 6 testes de API com respostas simuladas (isolamento de dados, autorização, cookies, chaves e prefixos de mídia). A sintaxe JS foi validada. O teste de navegador foi bloqueado pelo ambiente, e as integrações reais ainda não foram verificadas com credenciais. Antes de usar de verdade, teste com dois usuários distintos e uma publicação não sensível. Não é uma auditoria de segurança completa.

Documentação oficial:
https://supabase.com/docs/guides/auth/general-configuration
https://supabase.com/docs/guides/getting-started/api-keys
https://supabase.com/docs/guides/storage
https://docs.zernio.com/quickstart
