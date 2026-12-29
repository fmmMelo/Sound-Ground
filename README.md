# Sound Ground

Extensão experimental de sound design para Premiere Pro e DaVinci Resolve Studio no Windows e macOS. Também funciona como uma ferramenta independente em navegador. O painel usa controles em inglês e uma identidade visual própria.

## Premiere Pro

1. Feche o Premiere. Instale **SoundGround-Premiere.zxp** com um instalador de extensões ZXP compatível com Adobe CEP, como o Unified Plugin Installer Agent da Creative Cloud. O pacote usa um certificado de desenvolvimento autoassinado. Ele não foi publicado no Adobe Exchange.
2. Abra o Premiere e procure **Janela → Extensões → Sound Ground**. Arraste a aba para acoplar o painel.
3. Abra uma sequência com uma faixa de áudio padrão estéreo desbloqueada e livre. Faça o primeiro teste em uma cópia do projeto.

O manifesto declara Premiere Pro a partir de 23.0, com runtime CEP 11 ou superior. A extensão requer uma versão do Premiere com suporte a CEP. A instalação e a execução nas diferentes versões ainda precisam ser confirmadas no editor.

## DaVinci Resolve Studio

O Resolve Studio abre o painel em uma janela de Workflow Integration. O pacote requer um Resolve Studio com suporte ao módulo Electron da Blackmagic. A edição gratuita pode usar os WAVs da versão independente.

1. Feche o Resolve e extraia **SoundGround-Resolve.zip** por completo. Localize o módulo oficial em **Ajuda → Documentação do desenvolvedor → Workflow Integrations** na instalação do Resolve Studio. Use o `WorkflowIntegration.node` da versão instalada. Esse arquivo nativo pertence à Blackmagic e não é redistribuído.
2. No Windows, execute `Resolve-Windows.ps1` pelo PowerShell se a política local permitir. No macOS, execute `bash Resolve-Mac.command` pelo Terminal na pasta extraída. O script do Mac solicita privilégios para copiar os arquivos para a biblioteca do sistema. Os scripts procuram o módulo na pasta Developer e não substituem uma instalação existente.
3. Para instalação manual, copie a pasta completa `com.soundground.panel` para o diretório abaixo e coloque o módulo nativo ao lado de `main.js`, dentro dessa pasta. Mantenha apenas um nível de pasta entre o diretório de plug-ins e o manifesto.
4. Reinicie o Resolve Studio. Abra **Workspace → Workflow Integrations → Sound Ground**. Abra uma timeline de teste na página Edit.

| Sistema | Diretório de plug-ins |
|---|---|
| Windows | `%PROGRAMDATA%\Blackmagic Design\DaVinci Resolve\Support\Workflow Integration Plugins\` |
| macOS | `/Library/Application Support/Blackmagic Design/DaVinci Resolve/Workflow Integration Plugins/` |

Ao atualizar o Resolve, confira também a versão do módulo nativo. Para desinstalar, feche o editor e remova apenas a pasta `com.soundground.panel` do diretório de plug-ins.

## Primeiro efeito

1. Em **Specials**, escolha uma fonte como **Air**. Desenhe a passagem no mapa. O círculo central representa o ouvinte. O primeiro ícone à direita do logotipo alterna entre o mapa e a visualização orbital.
2. Use **+ Layer** e escolha outro som. Combine até cinco camadas. Clique na linha de uma camada para editar seu nível ou substituir a fonte. O ícone de alto-falante silencia a camada.
3. **Open file** aceita arquivos locais que o navegador do editor consiga decodificar, de até 30 segundos e 60 MB. Para maior compatibilidade, use WAV PCM. **Selected clip** lê o arquivo de áudio original inteiro de uma seleção da sequência no Premiere ou do Media Pool no Resolve. Cortes, automações, efeitos do editor e o áudio embutido em arquivos de vídeo não são importados.
4. Ajuste **Speed**, **Distance**, **Size**, **Doppler** e **Tone**. Clique no lápis para desligar o movimento. **Tweak** controla fades, eco, espaço e ganho. **Tone** controla altura, largura estéreo, saturação e filtros. Velocidade e altura afetam a duração. A espacialização é uma simulação estéreo. A forma de onda mostra as fontes antes dos efeitos.
5. Ouça com **Play** ou a barra de espaço com o foco no painel. Use **Reverse**, **Loop** e **Shuffle** para testar variações. As setas no alto desfazem e refazem edições durante a sessão. A composição não é restaurada ao fechar o painel.
6. Posicione o cursor no editor. O último ícone do cabeçalho permite escolher a faixa de áudio ou deixar a seleção automática. **+ ADD** renderiza um WAV estéreo PCM 24-bit / 48 kHz, importa a mídia e tenta posicioná-la no cursor. Com seleção automática, a integração procura a primeira faixa livre no intervalo inteiro. Se estiver ocupado, libere espaço ou crie uma faixa. Confira a posição e o resultado no primeiro teste, especialmente em sequências multicanal e timecode drop-frame.
7. Os arquivos de **+ ADD** ficam em `Documentos/Sound Ground`. Preserve-os e inclua-os ao arquivar o projeto. Uma tentativa de inserção recusada pode deixar o WAV nessa pasta. Para salvar sem inserir, use a seta de download.

## Versão independente

Extraia **SoundGround-Standalone.zip** e abra `com.soundground.panel/index.html` em Chrome ou Edge. Se o navegador restringir arquivos locais, execute `python3 -m http.server 3199 --bind 127.0.0.1` dentro da pasta extraída e acesse a pasta do painel pelo servidor local na porta 3199. O botão **WAV** salva o som para importação manual.

## Biblioteca e licenças

A biblioteca contém 30 fontes sintetizadas pelo próprio projeto em seis categorias. Os dez botões de whoosh incluem variações de velocidade e reprodução invertida de cinco fontes. Não foram incorporadas bibliotecas comerciais. Os arquivos importados pelo usuário continuam sujeitos às licenças de origem. O projeto usa a licença Apache 2.0 do repositório. Os créditos de Open Sans estão em `panel/fonts/NOTICE.txt`.

## Desenvolvimento

Use C++11, Make, Python 3.9+, Node 18+, Chromium e Playwright para Python. A compilação não requer downloads de mídia.

- `make` gera os WAVs com `tools/bank.cpp` e monta os três painéis em `dist`. O arquivo `bank.js` é gerado durante a montagem.
- `make test` executa os testes dos conectores com APIs simuladas e os testes de interface e áudio em Chromium. Ajuste o caminho do Chromium em `tests/panel.py` se necessário.
- `python3 tools/package.py` monta os ZIPs. Para distribuir o Premiere, assine `dist/premiere/com.soundground.panel` usando o ZXPSignCmd da Adobe e seu próprio certificado. Verifique o resultado com `ZXPSignCmd -verify dist/SoundGround-Premiere.zxp`. Mantenha certificados privados fora do repositório.
- A validação em Linux cobriu os painéis em Chromium, a geração de áudio e simulações das APIs. Instalação, comunicação nativa, timecode e envio direto nos aplicativos comerciais ainda precisam de validação em Windows e macOS.
