# Medidor de lucro

Aplicativo para motoristas de app verem quanto sobra de verdade depois de combustível, manutenção, seguro, IPVA, passe da Uber ou da 99 e perda de valor do carro.

É um site que se instala no celular (PWA). Não tem servidor nem banco de dados: tudo o que o motorista digita fica no aparelho dele. A única consulta externa é o preço do carro, em uma API não oficial da tabela FIPE.

## Publicar no GitHub Pages

1. Deixe o repositório público (o plano gratuito exige).
2. Em **Settings > Pages**, escolha **Deploy from a branch**, branch `gh-pages`, pasta `/ (root)`.
3. O endereço aparece na mesma página depois de alguns minutos.

A cada publicação, mude a `VERSAO` em `sw.js`. É isso que faz o aviso de versão nova aparecer nos aparelhos.

## Testar no computador

```
python3 -m http.server 8000
node --test testes/testes.js
```

## Como a conta é feita

- **Combustível:** km do dia ÷ consumo × preço do litro. O consumo vem dos abastecimentos quando há três ou mais; antes disso, é o que o motorista informou.
- **Mês ou ano:** cada despesa guarda o valor e o período escolhido pelo motorista; o cálculo converte.
- **Estimativas:** consumo, manutenção, seguro e IPVA de carros começam com um valor aproximado (`estimativas` em `js/conta.js`), marcado na tela até o motorista trocar.
- **Gastos do dia:** lavagem, alimentação, pedágio e outros entram inteiros no dia em que são lançados e somam no mês.
- **Oficina:** o gasto lançado como manutenção sai da reserva que cada dia trabalhado paga e não pesa inteiro no dia. Se a reserva for zero, pesa no dia.
- **Perda de valor:** diferença entre o preço FIPE do carro e o do mesmo modelo um ano mais velho. É uma estimativa, e o motorista pode mudar.
- **Despesas do carro** (manutenção, perda de valor, seguro, IPVA, parcela e extras): valor por ano ÷ 12 ÷ dias de trabalho por mês, ou valor por mês ÷ dias. Se o motorista trabalhar mais dias que o informado, divide pelos dias rodados, para o mês não cobrar mais que o valor cheio. A tela mostra a conta de cada linha.
- **Compensou:** lucro do dia igual ou maior que o mínimo da meta. No mês, vale a média por dia trabalhado. O velocímetro fica vermelho abaixo do mínimo e verde do mínimo para cima; o máximo é opcional.
- **Gráfico dia a dia:** custo mais lucro é igual ao que entrou no dia. Em dia de prejuízo, a parte vermelha é o custo que passou do ganho.

Mudar o carro ou os custos recalcula também os dias já lançados.

## Onde mexer

| Arquivo | O que tem |
| --- | --- |
| `js/conta.js` | cálculos |
| `js/app.js` | telas; `MOSTRAR_CATEGORIAS = false` tira a tela de categorias |
| `js/categorias-dados.js` | regras do Comfort e do Black publicadas pela Uber |
| `js/fipe.js` | consulta à FIPE |
| `sw.js` | uso sem internet |

A fonte Barlow usa a licença em `fontes/LICENSE-Barlow.txt`. Este projeto não tem vínculo com a Uber nem com a 99.
