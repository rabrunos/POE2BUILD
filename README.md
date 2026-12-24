# Atlas de Builds · Path of Exile 2

[**Abrir o Atlas**](https://rabrunos.github.io/POE2BUILD/)

Explore os únicos, procure um efeito no texto das habilidades e teste combinações de equipamentos e suportes. O Atlas roda no navegador, em português, e também aceita buscas em inglês.

## Como montar uma build

1. Em **Explorar**, procure um nome ou efeito. Use **Itens por habilidade** para encontrar peças que concedem uma habilidade específica.
2. Equipe os itens e adicione as gemas. Em **Minha build**, as habilidades de itens entram junto com o equipamento.
3. Abra **Atributos e ajustes** para informar o espírito da campanha, os atributos do personagem sem as peças, a qualidade e os valores reais de cada item. Os intervalos começam no mínimo.
4. Em **Suportes e valores**, escolha o nível, confira a compatibilidade e compare a base com o resultado. Acompanhe o espírito reservado e os efeitos que ficaram fora da conta.

### Trazer uma build do HTML anterior

No arquivo antigo, abra **Minha build → Exportar**. No site, use **Minha build → Importar** e escolha o JSON. A importação cria uma cópia. O navegador mantém arquivos locais e sites em áreas de armazenamento separadas.

A build, as notas e os favoritos ficam no navegador. Exporte o JSON para fazer backup ou trocar de dispositivo. A opção **PoB · XML** gera uma exportação experimental para o Path of Building Community.

## Dados e limites

A base inicial contém 524 fichas de únicos, 291 gemas de habilidade e de espírito, 642 suportes e 135 habilidades de itens. A tela **Sobre os dados** dá acesso aos 846 registros originais do comércio, incluindo variantes.

O cálculo é parcial. Efeitos condicionais, passivas, conversões e defesas do alvo podem mudar o resultado no jogo. As datas de entrada e alteração correspondem às amostras disponíveis do Path of Building. As notas das versões do jogo aparecem separadamente.

**Atualizações** consulta as versões públicas do Path of Building no GitHub. O aplicativo guarda alterações no navegador. Quando a linha é reconhecida, alterações apenas numéricas preservam o português. Novos textos podem aparecer em inglês. Imagens, tabelas por nível e regras de compatibilidade continuam na versão fornecida com o site. A consulta pode ser desativada e não envia dados da build.

## Desenvolvimento

Site estático com HTML, CSS e JavaScript, sem etapa de compilação. Na raiz do projeto, execute o servidor local e abra [localhost:8000](http://localhost:8000).

```sh
python -m http.server 8000
```

Use HTTP para que o navegador possa ler os arquivos JSON. Todos os caminhos são relativos, inclusive quando o site é servido sob `/POE2BUILD/`.

| Caminho | Conteúdo |
| --- | --- |
| `index.html` | Estrutura da página e dos diálogos |
| `css/` | Estilos do catálogo, da build e do simulador |
| `src/start.js` | Inicialização e carregamento das imagens sob demanda |
| `src/catalog.js` | Pesquisa, filtros, fichas, favoritos e histórico |
| `src/build.js`, `src/planner.js` | Equipamentos, vínculos, configurações e exportação |
| `src/equipment.js`, `src/skill-stats.js` | Atributos, custos, reservas e efeitos reconhecidos |
| `src/pob-reader.js`, `src/changes.js`, `src/updates.js` | Leitura dos dados públicos, comparação e sincronização |
| `data/` | Catálogo dividido por tipo, bases e referências de versão |
| `assets/` | Fontes locais, ícone e lotes de ilustrações indexados por `data/art.json` |
| `tests/` | Verificações de integridade e regressão |

Execute os testes com Node.js 20 ou superior.

```sh
node --test tests/*.test.mjs
```

## Créditos

Projeto não oficial. Path of Exile 2, as ilustrações e o conteúdo do jogo pertencem à Grinding Gear Games. Dados de [comércio](https://br.pathofexile.com/api/trade2/data/items), [PoE2DB](https://poe2db.tw/pt/) e [Path of Building Community para PoE 2](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2).

O código próprio segue a [licença MIT](LICENSE). Os dados, imagens e fontes de terceiros mantêm seus direitos e licenças. Consulte os avisos de [Path of Building](licenses/path-of-building.md), [Tabler Icons](licenses/tabler.txt), [Inter](licenses/inter.txt) e [Cinzel](licenses/cinzel.txt).
