// Regras do Comfort e do Black publicadas pela Uber. Para atualizar, troque este arquivo.
var REGRAS_UBER = {
 "fonte": "https://www.uber.com/br/pt-br/blog/mudancas-black-e-comfort-a-partir-de-janeiro-2027/",
 "consultado_em": "2026-12-25",
 "vigencia": "2027-01-11",
 "criterio_ano": "ano de fabricação",
 "black": {
  "viagens_acima_de": 100,
  "avaliacao_minima": 4.85,
  "cores": [
   "preto",
   "chumbo",
   "prata",
   "cinza",
   "azul-marinho",
   "marrom",
   "branco"
  ],
  "ano_minimo_por_modelo": {
   "City": 2023,
   "Dolphin": 2024,
   "Virtus": 2025,
   "Peugeot 2008": 2025
  },
  "ano_minimo_demais_modelos": {
   "São Paulo": 2019,
   "Porto Alegre": 2019,
   "Curitiba": 2019,
   "Brasília": 2019,
   "Florianópolis": 2019,
   "Vitória": 2019,
   "Fortaleza": 2019,
   "Goiânia": 2019,
   "Rio de Janeiro": 2018,
   "Belo Horizonte": 2018,
   "Recife": 2018,
   "Salvador": 2018,
   "Campinas": 2018,
   "Santos": 2018,
   "Sorocaba": 2018,
   "Cuiabá": 2018,
   "Belém": 2018,
   "João Pessoa": 2018,
   "Manaus": 2018,
   "Natal": 2018,
   "Ribeirão Preto": 2018,
   "São José dos Campos": 2018,
   "São Luís": 2018
  },
  "dolphin": {
   "cadastro_ate": "2026-12-31",
   "permanece_ate": "2027-12-31"
  },
  "retirados": {
   "Citroën C4 Cactus": "2027-01-11",
   "Renault Duster": "2027-01-11",
   "Chery Arrizo 5": "2027-01-11",
   "Chevrolet Cruze": "2027-01-11",
   "Citroën C4 Lounge": "2027-01-11",
   "Hyundai Ioniq": "2027-01-11",
   "Toyota Prius": "2027-01-11",
   "Audi A3": "2027-01-11",
   "Volkswagen Nivus": "2027-01-11",
   "Volkswagen Virtus": "2027-07-05"
  }
 },
 "comfort": {
  "viagens_acima_de": 100,
  "avaliacao_minima": {
   "padrao": 4.8,
   "excecoes": {
    "Brasília": 4.85,
    "Caxias do Sul": 4.85,
    "Curitiba": 4.85,
    "Joinville": 4.85,
    "Londrina": 4.85,
    "Porto Alegre": 4.85
   }
  },
  "ano_minimo": {
   "São Paulo": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2019
   },
   "Rio de Janeiro": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2017
   },
   "Porto Alegre": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2017
   },
   "Belo Horizonte": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2017
   },
   "Salvador": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2017
   },
   "Curitiba": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2020
   },
   "Fortaleza": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2019
   },
   "Brasília": {
    "etios_sedan_e_cobalt": 2018,
    "demais_modelos": 2019
   },
   "Recife": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2019
   },
   "Goiânia": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2018
   },
   "Manaus": {
    "etios_sedan_e_cobalt": 2018,
    "demais_modelos": 2017
   },
   "Campinas": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2019
   },
   "Florianópolis": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2018
   },
   "Vitória": {
    "etios_sedan_e_cobalt": 2018,
    "demais_modelos": 2017
   },
   "Belém": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2018
   },
   "Cuiabá": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2019
   },
   "Natal": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2018
   },
   "João Pessoa": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2018
   },
   "Santos": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "Maceió": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2018
   },
   "Uberlândia": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "Itajaí": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "Ribeirão Preto": {
    "etios_sedan_e_cobalt": 2018,
    "demais_modelos": 2018
   },
   "São Luís": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2018
   },
   "Campo Grande": {
    "etios_sedan_e_cobalt": 2018,
    "demais_modelos": 2016
   },
   "Aracaju": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "São José dos Campos": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "Caxias do Sul": {
    "etios_sedan_e_cobalt": 2018,
    "demais_modelos": 2018
   },
   "Joinville": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2018
   },
   "Londrina": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "Maringá": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2018
   },
   "Macaé": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2017
   },
   "Foz do Iguaçu": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "Blumenau": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2018
   },
   "Sorocaba": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "Piracicaba": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "São José do Rio Preto": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2018
   },
   "Bauru": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "São Carlos": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "Feira de Santana": {
    "etios_sedan_e_cobalt": 2018,
    "demais_modelos": 2016
   },
   "Palmas": {
    "etios_sedan_e_cobalt": 2018,
    "demais_modelos": 2018
   },
   "Cabo Frio": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2017
   },
   "Cascavel": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "Campos dos Goytacazes": {
    "etios_sedan_e_cobalt": 2018,
    "demais_modelos": 2016
   },
   "Petrópolis": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "Porto Seguro": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "Criciúma": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "Bragança Paulista": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "Chapecó": {
    "etios_sedan_e_cobalt": 2018,
    "demais_modelos": 2016
   },
   "Ponta Grossa": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "Ipatinga": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "Volta Redonda": {
    "etios_sedan_e_cobalt": 2018,
    "demais_modelos": 2016
   },
   "Mossoró": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "Araçatuba": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "Marília": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "Franca": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "Presidente Prudente": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2018
   },
   "Angra dos Reis": {
    "etios_sedan_e_cobalt": 2018,
    "demais_modelos": 2016
   },
   "Santa Cruz do Sul": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2018
   },
   "Mogi Guaçu": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "Botucatu": {
    "etios_sedan_e_cobalt": 2019,
    "demais_modelos": 2016
   },
   "Governador Valadares": {
    "etios_sedan_e_cobalt": 2018,
    "demais_modelos": 2018
   }
  },
  "retirados": {
   "Fiat Argo": "2027-01-11",
   "Volkswagen Polo": "2027-01-11",
   "Volkswagen Voyage": "2027-01-11",
   "Chevrolet Prisma": "2027-01-11",
   "Toyota Yaris Hatch": "2027-01-11",
   "Peugeot 208": "2027-01-11",
   "Renault Zoe": "2027-01-11",
   "Chevrolet Joy Plus": "2027-01-11",
   "JAC J3 Turin": "2027-01-11",
   "Kia Rio": "2027-01-11",
   "JAC iEV 40": "2027-01-11"
  }
 }
};
if (typeof module !== "undefined") module.exports = REGRAS_UBER;
