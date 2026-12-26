// Spiele-Ecke – Loch Nimmersatt: ein schwarzes Loch frisst sich durch 14 Welten, vom Dorf bis ins Weltall –
// mit Riesen, Duell, Schatzkammer, Sticker-Album und Werkstatt. 3D-Bild mit three.js, Physik mit Rapier (eigene Dateien).
// Alles bleibt auf dem Gerät (Eintrag „spiele-ecke-loch“ im Speicher), nichts geht ins Internet.
/* Loch Nimmersatt - Teil 0: Spielschrift
   Schrift "Lilita One" von Juan Montoreano, frei unter der SIL Open Font License 1.1 (scripts.sil.org/OFL),
   geladen von Google Fonts (nur lateinische Zeichen inkl. Umlaute, ca. 10 KB). Eingebettet, damit nichts nachgeladen wird. */
(function () {
'use strict';
if (document.getElementById('ln-schrift')) return;
var s = document.createElement('style'); s.id = 'ln-schrift';
s.textContent = "@font-face{font-family:'LochSchrift';font-style:normal;font-weight:400;font-display:swap;src:url(data:font/woff2;base64,d09GMgABAAAAACmwAA8AAAAAYAQAAClUAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGhYbhFIcGAZgAIE8EQgKgaQMgYJtC4MuAAE2AiQDhlgEIAWDZAeDYwwHG7BMs6KGsl56RwaCjYMAWQujKFmbfvFfJm9KX9BJk6DJcUUJjKMEdj5chK6ho+JEFeSHUCatu/1+tRYeobFPcuH5fr/fr73PxU2bZTyS8cRQSd7w6dbM2n/tN03a/AzPu63nAGQIfD6gsAUUVFDEMXGxBAcg4p45Z9NVNvbZXDY0M63OsjkcdXV3Xd1orbuy6QlWXJjkyJ7wVatS9Ap3lv6fP2DNPR8SDSSEMEgTX0BYfj99U3NGOpyJiwLLB2QIEezu2NrkFJ96dVqVYV7y917ztysZ7lhSZBkhALRQho+f+v5STVuPDzVIQcZjQfY63PuqtUPLMCCNNPluN5lMdt1j/f1UpXqZdudCcbJZAVwAtYCWFSDpaTTvfynjd0qOM/a3O2xn7Y7JwnoFqCwAWu500zXm8SJQQAoYLsCs/r/7qS0LXSFn7KzrSQlgzDdJ4X0YsNCsxsKAUHN2V2Mti0lMH9sjh6k2s8N37vBEJBKSuCeTZDKdZpY8kaA38Qzmr9nvEO1YY4ww8Dzv6Rd/frrynfN1ESSELpxXT9VDNtO8bwsSRS9iEIG1AgL4Aq4iwt/tbg+8iUeMxdxPTRmwwQH4XHizv1UVNkUawRXIc+Hp/O/IX5Gnje3oDq5pNZPNhp/2qRJFzQJ/UnHGDXekeOKFL/4EEIRWjFQWtF9A03oBZcRJrII4GX+WYCBJpl6xZYER0fBJlzYkuY5QooySFaXQfiQEu0Wy+6RCXsHQgq0CIkAXMlwxUqxDcSAzCfGUYtBBYtoFBKlWSvaaTIESnRAmlX2flAypBTQQATqIhThK5YEIz+AhyOK6YniDjGJJpPlCfAeJsaSjZC/SLKi1hFvggjvJXyhIkbzKUAaDJ/Qll1i+ZkUF1Mrs164lI6BU1d2W1E1SutqbI2CuVCgpZp+ocJFU+CH/3RdAQcZUNR+rpeFQzQfvonKwFRCgVy0G2ICzyHsyvgHKsWAJyGB2t1sa/I41gVDch2S14RwBZsvvj2UI+d0YT7wJqDRAqOYC8605dNPh2k/hzoLDZi08ZupSv/b7J5lL57K5PK4TN4Cr5PYueDzS7CyARLbrn8di2UUw157LXMU/1X539sZu+cr/+x/85XuBEfTjCA5iP9ZjGYSPjp7zzIJMQ5HYWQhZroCcBmQtEP2ZlfgeZ8YR19nGG9xQ5HAFUNuIzCJLYe1isXDMwExKlN0kpcHz46Gog1BUdDCcsDkZHajjhKNMSqonRcVo3EUiRBt9Zem/qFocjqFPfkgB5r9EkqXAzT2sLJeyXxuGAygcmp9l/etYKc/4GgizRNy1S9oMk9F9tWzWfZjHEmXxggqnym9+Qz01ZSNsI/p775VXU6U7YI5K7wKSVhs9rpvRtgPXO35Ih5B8jvrDfFVurrkPEHEM+ByI3G9otYMrsKX2PwUXPfufDSOi0bqEToooQQAXd7dIbranXnqgX9s1rQVYV2UoLUBQRAmAVIsxh7fkxcP0o9rjHGFRQBIRtgCTfqccV+sVQREtv0ZZTkBU4pdFCEisKERiBXAR4FHacSQxySNTqRm2Xp8r+wRmYkP7PGOATfV/2paVrNLI00DsqCLmXDjDdL2DiTK3YMUZahj7TZbD75AZuv67lHJ1rF0YhiOwcfolJZYqP2UeunriEuMLkhqmao1QrmvZWMqNmRpqS9ZTuhzzfaa9WLCdwV/MYLooEnnOg4DDlkLSN3nAIVQczsi4ewyqy1mY1tv4tT/52sMAQhOQ6W7q+UvhC3m7IGmeq2MnHIHz85BsS8I0VpiW1BRKYnquMcRkpB4/CvJbLmS069T7kkY4dPJR/N3SV7GuNtMlaaoU9zzmm86tosC64FTGPxlw/TIRKghK3uhZyoXUx3S9Yb6/0xGYsAwHy1VIqqCxzGFAmlZnU4HipdockwbKnETWPXCBdXlIdknJoakgG0qqQMww2nF2KqKyM97sGub0pkbOgdhPCxSfao/+yMHENGZmPzgVkn/S+6OnfQohyPIJUQM5fPrCDZZYzQy0PoBkyKGKt+ovvNkJyS5gHtkz1Md6UEE4IO9Lugvj2wUOc2hqorscBO6EixmQDRIYfJe0MBqua/kNzkU1gKRdCIm1GNzIUW+zMCTp5mF25yGUFPfpIQdhOFUeBdk2LdC4KeEPBxw+bmxhezNcwHpHv39eUtbBRJ7bYvZTZmleR+qbWrsr7+CUf1yfp4scrFsKqgJf1+ZF5dPDt65FS7HIww1/d46ub4Jh2ByOTJSxY3dl+h9N9emYYbq6dxITVsZRbfiPZrXWtrllFR2c7oekig6cpbjiOVj1hBxw74VXaexwwU2PZj5iF2tCdV/XAgJU2i6BdxLnGp/TLFcby6gnOcAhEOgxXUN73HhHGr3XtaSkKnwd6yxhganGeQZOs2Pa+7Jcoj/Uxm1f/vFY5c9CQRaUP84kcZjWDJxl/8NaCfPjAj3t77qZLNB5rTaeCuWBUujJ7LOTMwTaEe1KCuGJaJuUjxRW+0pHwY4ZyOkhsoa0ECz3N0uaBoGjnyur4KZcNsaai94yh8xytXcOy3c+BX1TDlohcrxeYkxy2HFGbrvOVFTgq53w0oeyZsgete8JEZGoM6P/LArCpinZdFNxhqikbhaxkZjSYvsNziwSfaZP6Vhzi64/t7MoGsvzLbGlf5zQgf1fR55udjBxzuBh4/hLGZDkx1vsrh6hrf2mJnhkrvqlOQrEnGzV09wk4dJBRK8Hhk+GSboIF4QN+ZqLRhW8dKsuCP5Fi9M1Puk05bPSbF95D2dbIroAd1XJN12qd6oP6q5AKFI6UqZ7gEyvcktTU7Mei65ECAhdfB+S83JAsLT8KuBRNKmhRGd5hqOTWuKQo85WL0hk8u1ugeJnjamMPU7jCaxLN7cbo2J7UJdjcJtb3Em8almdDJJ2Os83vWLmPiTOFGtmemsRG29w3lmdmVE3s4M1S5I5fIRxovqnsa/6GTSK/Hn4+iNbGTfZT5xGrimQG6/oYM9pERudZ1Hnuy5quZ5aMVn8656Z6k9WnsNVSabLkF7Yw9B0l3zGJPUZfMvqfN0l68R4O31ZoKm7KckFZoAYmwiIN4iWjTHmUrKHg9KS5pCvY/fCS3STq2sHd8nmC3guZxySPSPplSfW68crEo8wOGuDgUz30Rxezt6LStcrhJ6StKcQ79NpEFhhTJItcDJa3qBdrvZi0wL7kAGNj0sOwoxM68Y6OczxJXE+aiPTs0qU5HlloHSzTLC78/EiWihendjM/sOjMY9taLKfCYzdX3IlPXyW7/nNGZC+z4SpwVC2m7BYIVP82LMYLHuLYrMiOpezfkh+6imteyiJRUiQDt9rX8338wfofrV/H5uMhRDuCNHfaYLWqSO51sQk3e5mGJ7ARuCXlUhO2Obq2TNLSBpNV/Qsd81bMTvU0H4Okh6zgdCSGr1eHG8FUxB5sDuQ6GyfDdPdt6dmnWc6GjkjfPSdhUsYeCqCMdtXUNm606AWkl/uFbg49og63s4Ta7ELKRYLGFu/C/+iFXarS+elz9yItZF5hs9H1HHig6QKONyUQXHTBoqbCo8f7XVt5D+jaFnCUEZn+EiBUhG9L+M9gYlqdZhzuNKYh+Tdq6NyGtxD2g4+/ukLeYP9YrYgzSgcecJWHsa7GpiguM+Y3uUyHSteYkwPVmY6+IBD8qEqX4HkU0m+nFhQkHSZ6bUVgQIDdHZWlARryQFNu8FI4s+u+9qrrS1vZzfXdN+IrQzn3EFwKlSeNnmb8ObG1M7y/E5IJjc57aB8Nd/ZmejkjmLp5D2sk6Sz93C/4WC1P6muwBYrDz09FDcf0j5VoO5uHTMu642m21vBxD/1uvMhs0PgN0Ww0b3G+KvHnZZ5phoIR+OyKtVCPOJkI2DlRI8WbRWqO9aKO0HCGVGB9aV2EHjmlB/VVU6/D1jT7G+zqWG60JKSYyKCIr8zcM+uMKvfqyTKGac9WYj3pW6JyLDrdqYKybP02M839gqcnU/0hiN/vjHLhMrHtqP5CK8jkdU5wJiKfyTLVzjz27nSdCpFgfOtDTgQ3byCxs4TEQxbA32ZrsIVbKNwWnqCsRQ+XIO6R25l+jkkk44m0cFid+BVo9h+EfJow0Cyeyh/OeVo/iCbznDA+nw/hHSf6Z2lPv0IgwzWVau+RFKqj+mY55a/VG5hI9NLi2L5OFdR2Xp3vsYzemsxB3DE1Y15jBVZhDiilMaW/FOBc+kzHXtP4PJ8JoKR2IpPHhA+EmpJPVAV2bTuDtPVseMdoW9mPwFhnKH8hvQsMw1ufFV8vLXwr85djhhnj+cIVL4LHZWmFhpQ8zsQU208w3a5FzD/2W5UPKbpwPlXlOrO2upP5zzlQSDXnEjvsCqQkLCUKvzOdnEm0HBJjYVPp+PXtJUitMhbBUgHv4Wn9FhSCX0+czsbf5rxBjltM0jkam79hru9VQtcXuaQTEBDhbB4EUkJ9m3D/19OorIlp0auIEGOABRnQYCoa77Ip+GTGTOQZkPLk37nrRMuRusJbtk90VB2IgoVTkqwx0ogRGTTkDE1pa8UBEC91O/LAyK3dIjFWSbGlJkYHhZJifr/e9iOX4e3k3J7rJKzBJ5kIU5rTmxTQcNQChq1aWD3Ec9309Xk30JY3FySln7FLkd+oTH5tn0g3SuabDxZ8InhChWNCxxWpE5hyW2UVW1s8ygjtyu3ZX8JOLw1Flan3Nle5fBhsvDhtlKssGMmYAhfjjb8Wee1V12AsDkcVrAkHlx6GOJkjGk4F6QIPb7ETP0p0OrRfPv8N4d0/T08TLAER4uxfv5GSdKuc5WdQrCOkqR3MIFapEDgy8x667aZya3v69p0q8KBh2xYyqEgLV60oS8pGvyl/l06+KX+6AWUuuFjZR+a55FONCMPBh7bfbG3GVjd3qSq60NJpjpqKer6rZHBmdQ2t31g6EPThyTKAntNTadjVSJwmiP9KLcA73iVMvMa/7UICMT4vwmsWSunWnLtoIJk57IlBSrFu2sX5gLp5bX5ViMLdcZ207N0SuWF8CxO/fHiUxxHMkQIc4GrlpqOc+cI+yUsmkGwrYxl2fmMwBv8+ZOUf24BgfXMlXSVBxrfc1pBfTcxCY2eS6ZoWXIS/utGxhR/xqGnfsFiRWL/PY2xEzS1rT4I45GMncCqKv3Nz7RaPhuwi6P/orGUqZcWsXH8d/8tAcfMgIFQjbfs9lEehHkLrgYc+QiHy/LIlGpFuPUkp5iJZP6TYDvR+KH2Bs8i9FkJNEpqWyF0PGp0oAo5ruwZSUNIWWr+10UVuoLWArRqrLOMoxL5pJ7dJfqm+hspsFX7LsbHkcsR8GubYdSICHUCuQITWwZur5skDU8yJy+TWBMkISyAfWst2zQnHxT6ujcMzriSWvQs8Rx4LfDbl25PKb67x2Vujd/eaDu7WI9zayS2ZKmTHLmtjFdQddPeNR6rMujkovM1juU10pW1Xev/W+wvmKMSplqe7zpZLmrsOk0YcPvfX2tZwuNzRHlVJp5V5TjqXErB/CKMihSJmvyFFG6ymOfr6mfvqDZIkxBlU7ibyZXV2dhAkqtS7WL3uHKOGnvKzeVS6VUwc8mcNRqX1WFOP2vKrD4Tlh7G2eqy9UhZ3zxX8TsxjlOnYa9fmzsxgru3SF4g9TmaZiudZUaV2E9esLdk+ruJ87BbPPUNBc/aKwbigoNVI3MrbtTlmKFQTnLT6YOSzGkp77EjRLSkhIOtu5mTwyR4gpTAd+IX/Lv6L4PRnTvt+OOFl92L3HqTwcHM3b3dzzGC35OHi8GXnemHipOHX/Mpb6Z6M3eDg8luve5FlrZ/+wGVoIFK8cQ5ZVXZaivHc1YhydqACu+KBPjiQ8hLVRaL+TeTS/IitFCt6kDdoP1gPgCZ8n37SS3BzOAW0v4+0uVJwvnLpL4D7fwH9rUT1K/O2EKxiPPvvNFJ8UJbBTWD66NLcBHy3wTuWKJGkcfQowjAykHpWNOhe3xwMMvTNYn91LjbESsAZ9FbhrO3HpvZOFi8pX8n3it+myzOKDNv8zKDHCJ0HXpTAtiZDjeJJCgGCwai+LaKXCfzo6cm5vWQZ6yyv0NZUY2LJLrHlxPrj+nDrqKUMZ8AHMZkqDdYrgoVEfxvWwpwOqZ7/xjjsL1LpJ+32JDSJhkr0asaC0JbZU0Z7TWt+vliwHPBrMeEgTasEc2ez8e3XO51jnVM/nWhbxWqDQFWHAbjNXfAgVOwiW6jxp0HEQ4lhc03ls/7K6TFl5CLt1ComZE2XEO8Gaz0gvyd2eDA91rvNFx9cGBeemFKWee85wv3bTq+a2rROrl4YK1RyomPluO4ZTiGCvjh9NdGZNZ7XlxnZzncJKYB0ZIhFaBNZPc0v+qoO5upUwTsmV9yrSEX/DSz1Cvdz53F87Jk+Sh5biWPqW9gT6JEKaSAxkM6fNTtcBa7qLLmlwXt/yzYuun84jvdB/zZdpnLckShHaFy1SYwrRKtxbcg0CvS+IA1xmFybaXu3AmZrz66MWGGjq2i5D+dfUjtfUYGr7aqGoIeNfsC87J6qQ+rRiafsmMXZL4xcfWRGdq5g5IH/rqoh50kOtUJtzCGrHqt+V0GTafEJlaUZ5icBBHq9a84bJwWo7iK3I3YbKO+/SCdGXip71L/ztHnT0+vHjhk0zQ/ibP/0fP5SoWqtHdtup69nM+4tpI43KbQZlZXZCzddajnLSvRqNz8oq+DKo6GHR3gBngZG6AsEkq487Yym9OTpb9a9e+yIdkc3I1KQXEYReJbSMBEFiZ5W4QlbK9LK38NxcPzsPnYf15yti9EZIby9a7kLwtIrnPVka7gpwtlIrVXPglx7TUUoDbujzD62fWcgnA4RgRZWC+JXbT/hOnw2YWAlUjrIe/dumvrwYqAPs8zM66UZIKvn/HM/lBQtxtWU7pwc3NHoBSeK1aBj3fiLKTb5VMGKCfywN5T0AA0XNUEbSQ2f8D/29D+RODXEa/agp13LDrxP8HZZoKVn7yBHrNy4NTxjYfOblBX0NUoMcuQALlV0IOj9Pti4guAkQhdg572PO2Haz3lGuVVzws8ZSXNgYIH1X25GqhYIBYUQwYo2UvslQwpctVQsWX6HMb6gE0SyyFKniL8J8NCNWtg+j28JfsQ72cvyBvO8wZfbSm9CsZsha5AoHG2VNueb2lxyP8q1dLtl3tOcOVnYuUDImgqo1ynvNxAKnOSiuaSvKirwRuQRCavaFwbOI/eusF2GV6L8cietqi67ZsEBZiM8oCswO75jvkYPHM5NhoNzBTKz217fH1JJ0ibCXpOLGbZVs8A+CQMbqH7h7OODjEOHS0Z6D+FD03YKo/LCzZvCzWDLosUcheP079mQWNNplz/rN7dMIjT2egIW2z53w0WLoCVepR9j4aWlOxP4xRFmChX33I3rNxeTu4+bhvMcdW8t+WMTEIP3/EM6mawe+5o63j96ZMxrmm/cujrEBl6QbgLiPzPLdXT7ECom3mvnmroX9BQHNHItrey4rsWt7/PE1BDqx9m31gfFltS29lkEZQJa/xjWQaQTiBfIk83QKWObo6l0CBSbS1o2Et+QL6ev3KexbZFlaecd/88OTJFmkcFmMOIeBtmeZR52DCcWsdKQCH614bkxtksxsgBecClsJon3VW0P2ZVdMFB/330BBSjSNKwLrjI1qElRUHSQh5hKBLv3zCkB9i1bbSSFWdjvT/piE6QYsOdO6A7rbiwsY5lRvlsTNquFSTacNoGlXvB0g3nqlkxKMfb2z9C+YM+O/JJb+/t9k7CcJoHI66DSARUynOLWEqpkkNlvtgX2cMWFtTlPrKU7XbtaLcGNv9FMUBOsu/HBqv5B+ajvb/PYiWygI4P47SrDU9RVB3L01WA1c7Pukd4nAiszrPx8Cz6foHa0/EUlwDI/OjqxA0zpHOh5M8+fUjtBcK1vzEg5HsPPhP7IpVoh2SM1Y4ksw17Fg1KigdCbLouG1NTtvAgoZqnYPvgXlU8yNLmFGh2nvfF0PEcJ/Rlap3j22imFHiM4A7ZnttLmvjQMW/Fm2ivmz7QtzN3Od8HtQXgzudsnfRfgst3VIWOzOt607ZycsFi1zbOVSmhL9+dA5yHCHqGGokk8GktTMmjQLGD89Ke3D213Z+bO9IYQ9xevzzPH0LiATTYQ//nUmfHuwUrr8zJ0+44qWIjuep3oK0pcLmdizO8h8rxcQCmMg9CO8GDWpxo2HajytHBOEQWCL0oJlKo2i40GzeAA0+yilo+LV78TCf7V1cf87PWbj0cGh3OjPIVsvfCSYq8kFU43rnTR8EkEr0Xfwh1lxJHulLBikowlPmgYxIsUU4eXOoF8DfCZhj1CjWMDFTcKzArB5y7iRxCUHRN8anzk9mr5xG1pb4rMEPI1aghIB4kpsRZYuZlHy/blDR/cq09HGNNzyzMfvjQ9ggO/IVC5+sBaj8hK84SBT5Y531ovswBGgrF9GE1NAcV58z3iHDHzHvr/0iP2n1VivWHSBoCM4g8IsfSRkmnNzNtOacZUYMrnxyOTisR4/pwDjI+RqoAtLkfW7qnmrs/NndPeWSOVI4AqyFUH8qKZ79EIn4YKGZhnCzDPTeVN8yUL44X/ieKhr4NWFCQC/PM4E+r1JKlbxe2P432arU9aDtSTzPmtG9/wf3n5N8CgAKolGQLZBSD6MSaEyo5zo9QSx0DRoUckt7TGm/rFATCBg1SdzaF4Nsiq9GVRK8v5NCpLpqqvTIGjAttUGR9khuKsks01e4uzEOAhMDF5Vihsz3JKlIO1juRvJ8YijVDPZAGCN9gD2IFMq79VBjmACaCzgtzGA/kKabBRXVWSmYFQLwXnkVoTN4xoswsYc/zosdtwPMt2rfFLuuJ+3130SPZI7dHDolPHZMSgJXEGBtNmUcxakHie1+3dQGNP5qeAGQ9ihYS5L1HfohaZkZ5VzypnbbIrkarkN5e2wH6LXbYWfNK+cY3oD315SZESQqSHD8OXEwo11o4BOWegAVn/zuEJWoYaBUulOCcQ4FO/wEeX0U7i+LgOUzbPEVPs+C9vUffl/TpZ0GzSq18EdbxzkGiksf9putdD+zg1sB8ESHzDnQHowM6enXfuDwl1J9CXRMVEj4rPz7t5PelD9DeCzY15daxp8kohT/Q/imwgXlvFZxoASX0E9EKtx7DevyRZW3llCKkTO54URMCQh0qDtbHnMwXmHwO9oNDVhv53uzw/z5u4d3KyQpgaML0LpPBFD+KvBSxcI3topVzbDSXDmoI18Ail1SE4e1BUpPAVVBMim8NWc/rNRpR8WZ8HI1Ki7MNImGKH2QH1fH6voZk8EKY2SdqZBly4ZUychy4v6W6TRETo8SPx3fFxPjOg41GBZ45gVcaDOaFuXq9F37MDe9p0HstSIiJ6aodwHsFeWYKeLlKZa5SLZUBn6mOC1DB0Xjq+0KzXahds1yPq84uZYihyUDSCsKSNyVtgippOpTgGCuHYPSHRUZih7yDkOFLFGYA3NhcgBHC/zGXg7SkQbLdWIVHCptQEsWJdvbReaRGe2rdrBJSesrrYtoZVIF7zpok+hwHQZbLfKOzX7goNdrjbzcVL21uZafFinBxcSRH63PeTSdlu7rSVVJ/0C9ELkH0oJcgnix7DAJMGY83bfpVFP2f1tb+ppbBltYjn+cwIhNzAW1Ci08xfP1ZB8JbpAxIIQg3RfeY9WFcB7AsUSzdEbYiWl5kb+fGLCE78drnfNJ6hCndsxvcSdALCaqHxcSNeJG5IPtVL/Xh3gtmuDMfzlu4tH15HpzfCZtbb3WWB2YMFD/oK/6r02knCFrj7ASqR4VtCInm9KeYvc5zkyrBd/g6WmDPCrdJx2XhbAmEgsp2TZCl0IHhAIQn9xiSlhuSdxmSl+N+Sz+nP5p+VA8yLdE16LyesYx6FitEZ3EqrDe7ajSTs+U3SsjjHjAprzFtFuoornMytUnRuVYQ3Y91GioQUHm6ACz/kQtgLoUDElbQpByCiz0G2UFFEz/QycGN3hiBhpodyJO63fg7+l6hlgwqiOhJhpN5R5IV5lk2B6vsi4wu01j/QaTaR9wdTj6/mwBGyMRIfdVQWVnhIXKnUiTrpMhQsF2Vvacd6QXeeyV5pQr/AsqXkavywfT9QuAC5tb7MBwoJym+ckeji63otV7sPg2eHghFN6P/lhKKCZtJQF3FnMf5ImKdbz0RPGTmw/UFcF778oVL8+D8erJ574WH1N4Htzr3HXxei9QiOUpcsMxGUTyigwVFp5x6LMHZdJDvl+dBH7VIR+x+DC/hJOTdNbf3yl1wKisgHiGi4D6EG7Q/IyQGU8iA71+0A7+TCjf6+qWUAbJcSh/uWb1Q7wJpn5++ckvVYQASm1DCWbyV1V6p8Awc5uk7wst2TJ8cmNskx5IK9HlnLTH5LLLiJfqJXBTXa8qxyTnvkjg0B0ZbtmpbtNQFzUUJ0KT4zTD7JCZ8QDYy3sSEziGaE+X5I0eulvHyA9LKPZXViMVyuC1bQ9rfxRNM1n6q4V8og5QTOce73iGz34LayvBsCcGajrJJpNj4DnSsxi8fUh0+u1Bb4W0RP0estWIqgc/9HJPYT1bTgYfv6yLpY0wENZNvxN8krODFd0CS+98fS7ESVKz7UIWncIdQLSMCBTdYXcxZ4Wyx8cX8k0QktEH8gRXSMiaEOoETJNeg7OmKpELn6/G2XLJ/4irVU4rxmiD9WFiAglwoxc0FnHhvzAzvPrVs+TPKcFtfmJx0gnSIEM02YJbtkoeWpNgthkE2/leNiqdekqilScrvFzLCQ0qqG+99ksxyhgdeAnjeyKZuliJLrpnh+HqyubyistLa1hXAZlNERYWZsP///TDaDN9lZflMMzN/WAJgnjo7s+DoULd3tEvsBqzTA1sS2TWuLL15oH9lwAJhdAkenmpLjejVlw5kH4gopK+YCHm5M9ALLzeVg4aj5Afke3UxywWZE2RdKrRXYqL4j/ASzHfkQAJOfpCc4tLhsdIhabhOgX8zGaPNPuW0wM/PJf66N1bPAyA5iU/LtkIbdiysrzuzCF1IQCywz7Ab6399ECxHx3g4iT/jY7jUkbVqgZhyHz/Gv6r84xf2lzERKMD149rzFuU9qkno880IZXvu31ZYnl75AsImmcaiCBjj5vgE1VigMwy9rR6nKhV5ZoYhx4Tir2a2GaaIFAJuV24/GVYfdHvtslZ9kNP+Hr4wlaJJz1ZtO+WDticE7asxnhba2fim+es1AnF6UY5627FwvPcjZnhIjluCiDSjnU4TiQSZIk/uIURN9e2jQfOWKZ3fDzFQmAjSZlZITgyuYNHjgwms/6EIZfGn8wf8QKqZ3H9Zk1Kve0rxewH4KxqiRG28x15a4laTMTYDqN+QAwgQvBCdTQRJsZ6u8T0EGd48KeO0/vsWcp5v4eDpRGZOjV1PeECiT3BMpYlo3X7ymZZ4ZFHbt7QVVjeMlWWaxZKAyrtyD/4HJxxSLrbfBjrNOoMrHE9DoAMIH46cDOw4IZEoPgnGjkmGDhRNHYrrEwiDayCC63wIfdemIlZb96CU/d/I1UiknJ8CLlF6YpgxPRTEF0jyDVFNF9+Exa6BUymMopHB3c/ClV+bu4slkd8XY3iNNyBv7p/iTU1/DBKdQ9S3Y10LGx/sJDjLVSDVOsh9eAcwMTqggQ9qYUxKiyVRxLPGw08ARLHiCpvi8U1YxZPwp77NGivfRxj3fGa1q2YmPixoW1yOM+6lmwTRuPTzzJ0ksSz0IWHPTONaD4Egf3ZqOsAjLMAfezNK4fm5J3n44i6kbfbpHjiRc2x4sfRABuUo5VS2JDUsYVuwOf9kuT003sLyO7/tzlH39Sf6Z+T28vM2ECLFk2YXQXfmaG0aMCiPu3RAa5ROoHM0MAFEiBPYPCpvR7ctA4lTk/C6c4wNYYETpL0KsWkvWDJ81VVzsk2N9BjlVc7IqcEnkLBQx6fCNjDOrYOfgd0TrVGIhqDkdw8Q+zim/ifcdTvQ7fi/0TozIQADJbg1+LT7KqyJxv/hiQ03ku10f2KsHC4okviqo/gMO6JdBv6MgDaKX08UZhD6PKJN9ltwljZnaVpIWC6JnnfwbOSB04tURSLwNg2qh95K4XL4Lrmc7Pb1JVwDoTaLdgQZgpx3IbeRakiECGG4JlOyUbhuja8pH7wS+Eq87DHmoo7MlO7WBOzKb2+VhPl0jmYZjaOZWTS6CLkA5O0HT7ss+f5Z6wnxpqvqkoxbJnaCca573gneWyvTbuR9YtxJwK5P/kgIdtbcfoYGze8s1037az8L2Cc+7ztbuxaeyuyJxCW1Cr/2/y6TGDpJn1q22WIbBQFku7Di10oaI/KOO80KXrI/e1Ft6CKE/e67ILGIrsOPsh+3qzNI+/+TOHaf9qoX6QjQqHDv0NYV8yBik2ppgCZogi6Tbdq3XUI3C7bu/9p4ISbZDP9Q6Fu2euv3P383Bt6PXouKUHjQZhK/WVImUXUBtG+QtVkhhLVfe3LtBPs99r7CWF14+YM9ZxnPwGAg6ktR+Gub10gyf57uCxZA3rokQWSlpQL2Y91d4ZTD1jdKIdD/Z2hFWLQI80o2RBd6Pcj4ra+Te1MnFMJuOBPA336s7XVBYjvePl1iFUkCXbtEMuvbectzl7L2UFvSvy6z6g2gJivmWbGvOcKRbKoS63Of1tW/5dzQSe4aPDTaGYPdo+jT93qtEy5RIf/rMopR/g3cgwq6d/GuUxBFZIRnLcdE1c9ITVZ0IiFZ2fCr7RnGZF2G3Iv2KGmiA6rEbYZf9kwCOZ+lMUkbHlLvHna9EF6T2th3KwO54MP92s7s5PUhNK0BFoCw+m9pDWcIQf+BNV8AeP5CX4Npb/EEd+JtBPBEQSYxWyeI9JVRbmPxxGOdy2UKSp9y9V9WSSDxhrAXJjkY79j4bSRWQr3DMrZHRhLGkjnqwTtbUniCnBzQRXzXIagfORGRi4dWX3IKwfcj+wIw8iaSIkAKW/nAKyXFzvEsQvjLIWw5gg6T54FdIZlvyLxPUil2i8g8BPIWtM6ROUh0S8jqImsEuwBuncMuhiwYy2kIncduLaw5R6kPqYLrPDk6n6FIkPOxO0JcC3fTaULgr54Uuw89b3SfoluPnDXRfiIRIpFgFweTSCQ5MjghchZE5wp2FtDtQfYcmhXguEShcdfvsJqHoFEwcodmMXY1ZlbMsOsockgi4vsSq/sSWg3Int6KiLzKqSFx+8bwEIyUR7FL3BsVtwVEmSiWyVcPLPNoCiI6HPF6C3CV3DE4W0bU75KehvEZmF4uVRHCWg5/8dtmEy8egnwhydbpRxrSnLut5BrCXimcLQ+OVkMYRFcTt7aJ7fV9JuUM02Q+pflYwpWwoH2w+3rBRCHsnbwcToBBTEhI35jOSw2HN784XSn2IYn2sYj1qNgIine5H4ViZkkLoF4F77wkRaJuCW/zmN5SAX6QtFMY6H99BfM5Ph1LoWDxii2IhgyiXCq2NToO9WSCFeJ4vX7OuYISIZTDJYo/+yWGRpmHO8wSN6JRl7gTjBf5WwmYUnOEKgTgnlgtR5Uil2qc+W5U0xxD5SkqoKSeWtSBiYpIyvJlmTzxildJqNx1uXhUkvSQMnRq2XCZ6Gpeo8fzik8uFwB353AXWEmyN8jjoFhXFqg1hzp2laSrQrkKje55Qaum5iIih7NWNdfNsbkLlDnFPB5aSaUdGrs5CuG6kb3IJs6Ie17vAwrRI6/uAarTlBsdtYXLJabjpawTc+H5b+FhyXGDdggZVa6f3Vnj3v1SonjhjQ+++OFPAIFAkIAhQ4GKHfbQoMOACQs2HLg4wIOPAEecECLCGRdcESMZz+rfgwcyPPHCGx988cOfAAIJQk4wIYQKE05BSUVNI4KWTqQo0WLoGRjFMoljFi9BoiTJUqRKky5Dpiw7LdJu1DrPdVhmic322zUr1i202r/+s9R6Xc77wwdbHPDJR9N2OOSqyw7LlmOFXNflueKa22646ZYX8k26Y9wRBd5b6Z4pdxV65Y1uxYqUKDVHmW3KVapQpVqtGnXqvdSgSaNmrVqM2G6uNvPM99pbJ/2i34D7HnrgqEHHDbvgmCEXdepz2hk/z5oN7z5q/4qkC2Xe4IUprf/GmTzibPvXeikAAA==) format('woff2')}";
document.head.appendChild(s);
})();
/* 🕳️ Loch Nimmersatt – Teil 1: Bau-Werkzeug + Dinge (Natur, Obst, Picknick, Strand, Bauernhof, Süßes)
   Alles wird aus einfachen Formen zusammengesetzt (eigener, bunter Look) – keine fremden Modelle. */
(function () {
'use strict';
var L = window.LochTeile = window.LochTeile || {};
var T = window.THREE;
var PI = Math.PI;

/* ---------- Farben ---------- */
var F = L.FARBE = {
  W: -1,                          // „tönbar“: weiß + Farbe des jeweiligen Stücks
  braun: 0x8d5a3b, holz: 0xb07a45, hellholz: 0xd2a96a, dunkelholz: 0x6d4428,
  gruen: 0x4caf50, dunkelgruen: 0x2e7d32, blatt: 0x66bb3a, gras: 0x7cc44a,
  rot: 0xe53935, dunkelrot: 0xa3121a, orange: 0xfb8c00, gelb: 0xfdd835, gold: 0xffc928,
  weiss: 0xf6f6f2, creme: 0xfff3d6, grau: 0x9e9e9e, hellgrau: 0xcfd2d6, dunkelgrau: 0x4e5257, schwarz: 0x26282b,
  glas: 0x8fd0f2, blau: 0x1e88e5, dunkelblau: 0x1a3d7c, rosa: 0xf48fb1, pink: 0xec407a, lila: 0x8e24aa,
  sand: 0xe8cf8f, stein: 0xb9b2a6, beton: 0xc8c6c0, lampe: 0xfff2b0, dach: 0xc0472f, ziegel: 0xb5543a,
  schoko: 0x5d3a1f, keks: 0xd9a35b, waffel: 0xd9a64e, heu: 0xe4c35a, metall: 0xb8c2cc
};
var W = F.W;

/* ---------- Bau-Werkzeug ---------- */
var _e = new T.Euler(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3(), _c = new T.Color();
function mx(x, y, z, o) {
  o = o || {};
  _e.set(o.rx || 0, o.ry || 0, o.rz || 0);
  _q.setFromEuler(_e);
  _p.set(x || 0, y || 0, z || 0);
  _s.set(o.sx == null ? 1 : o.sx, o.sy == null ? 1 : o.sy, o.sz == null ? 1 : o.sz);
  return new T.Matrix4().compose(_p, _q, _s);
}

/* Feinheit: 1 = schlicht (schwache Handys) … 2,4 = schön rund. Wird vor dem ersten Bau gesetzt. */
var FEIN = 2.4;
L.feinheit = function (f) { FEIN = f; };
function sg(n, min, max) { return Math.max(min, Math.min(max || 64, Math.round(n * FEIN))); }

/* sanftes Rauschen (für Laub, Steine) – gleiche Stelle → gleicher Wert */
function rausch(x, y, z) {
  return Math.sin(x * 1.7 + Math.sin(z * 1.3) * 1.5) * Math.sin(y * 2.1 + 0.7 + Math.sin(x * 0.9)) * Math.sin(z * 1.9 + 1.3 + Math.sin(y * 1.1)) * 0.65 +
    Math.sin(x * 4.1 + y * 0.7) * Math.sin(y * 3.7 + z * 0.9) * Math.sin(z * 4.3 + x * 1.3) * 0.35;
}
/* weiche Normalen: Punkte an gleicher Stelle teilen sich eine Richtung */
function glatteNormalen(g) {
  var p = g.attributes.position.array, n = new Float32Array(p.length), map = new Map(), i, k;
  var a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), ab = new T.Vector3(), ac = new T.Vector3();
  function key(j) { return Math.round(p[j] * 2000) + ',' + Math.round(p[j + 1] * 2000) + ',' + Math.round(p[j + 2] * 2000); }
  for (i = 0; i < p.length; i += 9) {
    a.fromArray(p, i); b.fromArray(p, i + 3); c.fromArray(p, i + 6);
    ab.subVectors(b, a); ac.subVectors(c, a); ab.cross(ac);
    for (k = 0; k < 3; k++) { var kk = key(i + k * 3), s = map.get(kk); if (!s) { s = [0, 0, 0]; map.set(kk, s); } s[0] += ab.x; s[1] += ab.y; s[2] += ab.z; }
  }
  for (i = 0; i < p.length; i += 3) { var s2 = map.get(key(i)), l = Math.hypot(s2[0], s2[1], s2[2]) || 1; n[i] = s2[0] / l; n[i + 1] = s2[1] / l; n[i + 2] = s2[2] / l; }
  g.setAttribute('normal', new T.BufferAttribute(n, 3));
  return g;
}
L.glatteNormalen = glatteNormalen;

/* abgerundeter Kasten (nach dem Prinzip von three.js RoundedBoxGeometry, MIT) */
function rundKasten(w, h, d, seg, r) {
  var tot = seg * 2 + 1; r = Math.min(w / 2, h / 2, d / 2, r);
  var g = new T.BoxGeometry(1, 1, 1, tot, tot, tot).toNonIndexed();
  g.deleteAttribute('uv');
  var p = g.attributes.position.array, nn = g.attributes.normal.array, v = new T.Vector3(), hs = 0.5 / tot;
  var bx = w / 2 - r, by = h / 2 - r, bz = d / 2 - r;
  for (var i = 0; i < p.length; i += 3) {
    var x = p[i], y = p[i + 1], z = p[i + 2];
    v.set(x - Math.sign(x) * hs, y - Math.sign(y) * hs, z - Math.sign(z) * hs).normalize();
    p[i] = bx * Math.sign(x) + v.x * r; p[i + 1] = by * Math.sign(y) + v.y * r; p[i + 2] = bz * Math.sign(z) + v.z * r;
    nn[i] = v.x; nn[i + 1] = v.y; nn[i + 2] = v.z;
  }
  return g;
}

function Bau(std) { this.pos = []; this.nor = []; this.col = []; this.ext = []; this.mat = []; this.std = std || {}; }
Bau.prototype.add = function (g, farbe, m, o) {
  o = o || {};
  if (g.index) { var g2 = g.toNonIndexed(); g.dispose(); g = g2; }
  if (!g.attributes.normal) g.computeVertexNormals();
  if (m) g.applyMatrix4(m);
  var p = g.attributes.position.array, nr = g.attributes.normal.array, n = p.length / 3, i;
  var tint = farbe === W ? 1 : 0;
  _c.set(farbe === W ? 0xffffff : farbe);
  var fs = o.fenster ? o.fenster[0] : 0, fb = o.fenster ? o.fenster[1] : 0, le = o.leucht ? 1 : 0;
  var glas = farbe === F.glas, met = farbe === F.metall;
  var rau = o.rau != null ? o.rau : glas ? 0.06 : met ? 0.3 : (this.std.rau != null ? this.std.rau : 0.7);
  var mt = o.met != null ? o.met : glas ? 0.25 : met ? 0.8 : (this.std.met || 0);
  for (i = 0; i < p.length; i++) { this.pos.push(p[i]); this.nor.push(nr[i]); }
  for (i = 0; i < n; i++) { this.col.push(_c.r, _c.g, _c.b); this.ext.push(fs, fb, tint, le); this.mat.push(rau, mt); }
  g.dispose();
  return this;
};
/* Quader mit runden Kanten: Boden bei y  (o.rund = Kantenradius, 0 = scharf) */
Bau.prototype.q = function (w, h, d, x, y, z, f, o) {
  o = o || {};
  var r = o.rund != null ? o.rund : Math.min(0.3, Math.min(w, h, d) * 0.14);
  var g = r < 0.02 || FEIN < 1.2 ? new T.BoxGeometry(w, h, d) : rundKasten(w, h, d, 2, r);
  return this.add(g, f, mx(x, y + h / 2, z, o), o);
};
/* Zylinder/Kegel: Boden bei y */
Bau.prototype.z = function (rO, rU, h, x, y, z, f, o) {
  o = o || {};
  var seg = o.roh ? (o.seg || 8) : sg(o.seg || 8, Math.max(10, o.seg || 0), 48);
  return this.add(new T.CylinderGeometry(rO, rU, h, seg, 1, !!o.offen), f, mx(x, y + h / 2, z, o), o);
};
/* Kugel: Mitte bei (x,y,z) */
Bau.prototype.k = function (r, x, y, z, f, o) {
  o = o || {};
  var voll = o.roh ? (o.seg || 8) : sg(o.seg || 8, 14, 48), ringe = o.roh ? (o.ringe || 6) : sg(o.ringe || 6, 9, 32);
  var phiL = o.phiL || PI * 2, thL = o.thL || PI;
  var seg = o.roh ? voll : Math.max(2, Math.ceil(voll * phiL / (PI * 2)));
  ringe = o.roh ? ringe : Math.max(3, Math.ceil(ringe * thL / PI));
  return this.add(new T.SphereGeometry(r, seg, ringe, o.phi0 || 0, phiL, o.th0 || 0, thL), f, mx(x, y, z, o), o);
};
/* Knubbel (Laub, Steine, Kokosnuss): runde Form mit sanften Beulen, Mitte */
Bau.prototype.i = function (r, x, y, z, f, o) {
  o = o || {};
  var det = FEIN >= 2 ? 4 : (FEIN >= 1.4 ? 3 : 2);   // three.js: (det+1)² Dreiecke je Grundfläche
  var g = new T.IcosahedronGeometry(1, det), p = g.attributes.position.array;
  var amp = o.beule != null ? o.beule : 0.1, fr = o.frei || 2.2, sx = (x * 3.1 + z * 1.7 + y) % 7;
  for (var i = 0; i < p.length; i += 3) {
    var l = Math.hypot(p[i], p[i + 1], p[i + 2]) || 1, ux = p[i] / l, uy = p[i + 1] / l, uz = p[i + 2] / l;
    var d = r * (1 + amp * rausch(ux * fr + sx, uy * fr + sx * 0.7, uz * fr - sx));
    p[i] = ux * d; p[i + 1] = uy * d; p[i + 2] = uz * d;
  }
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  glatteNormalen(g);
  return this.add(g, f, mx(x, y, z, o), o);
};
/* Ring/Torus: Mitte, liegt standardmäßig in der x-y-Ebene */
Bau.prototype.t = function (R, tb, x, y, z, f, o) {
  o = o || {};
  var bogen = o.bogen || PI * 2, segR = Math.max(3, Math.ceil(sg(o.segR || 14, 18, 72) * bogen / (PI * 2)));
  return this.add(new T.TorusGeometry(R, tb, sg(o.segT || 6, 8, 20), segR, bogen), f, mx(x, y, z, o), o);
};
/* Satteldach (Prisma, First entlang x): Boden bei y */
Bau.prototype.d = function (w, h, d, x, y, z, f, o) {
  var a = -w / 2, b = w / 2, e = d / 2;
  var A = [a, 0, -e], B = [a, 0, e], C = [a, h, 0], A2 = [b, 0, -e], B2 = [b, 0, e], C2 = [b, h, 0];
  var tri = [A, B, C, A2, C2, B2, A, C, C2, A, C2, A2, B, B2, C2, B, C2, C, A, A2, B2, A, B2, B];
  var arr = new Float32Array(tri.length * 3);
  for (var i = 0; i < tri.length; i++) { arr[i * 3] = tri[i][0]; arr[i * 3 + 1] = tri[i][1]; arr[i * 3 + 2] = tri[i][2]; }
  var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(arr, 3));
  return this.add(g, f, mx(x, y, z, o), o);
};
/* Walmdach/Pyramide (quadratisch, auf w×d gestreckt): Boden bei y */
Bau.prototype.p = function (w, h, d, x, y, z, f, o) {
  var g0 = new T.ConeGeometry(Math.SQRT1_2, 1, 4); g0.rotateY(PI / 4);
  var g = g0.toNonIndexed(); g0.dispose(); g.deleteAttribute('normal');   // flache Dachseiten
  o = o || {}; var o2 = { rx: o.rx, ry: o.ry, rz: o.rz, sx: w, sy: h, sz: d };
  return this.add(g, f, mx(x, y + h / 2, z, o2), o);
};
/* Drehkörper aus [[radius, höhe], …]: Boden bei y  (o.weich = Umriss als sanfte Kurve) */
Bau.prototype.l = function (pts, x, y, z, f, o) {
  o = o || {};
  var v = pts.map(function (q) { return new T.Vector2(Math.max(0, q[0]), q[1]); });
  if (o.weich && FEIN >= 1.2) {
    var kurve = new T.SplineCurve(v);
    v = kurve.getPoints(sg(pts.length * 3, pts.length * 2, 48)).map(function (q) { return new T.Vector2(Math.max(0, q.x), q.y); });
  }
  return this.add(new T.LatheGeometry(v, sg(o.seg || 10, 16, 48)), f, mx(x, y, z, o), o);
};
/* Fläche ausgestochen + Dicke (Form in x-y, Dicke entlang z, mittig); o.fase = runde Kante */
Bau.prototype.e = function (shape, dicke, x, y, z, f, o) {
  o = o || {};
  var fase = o.fase && FEIN >= 1.2 ? o.fase : 0;
  var g = new T.ExtrudeGeometry(shape, { depth: Math.max(0.001, dicke - fase * 2), bevelEnabled: fase > 0, bevelThickness: fase, bevelSize: fase * 0.9, bevelSegments: 3, curveSegments: sg(o.kurve || 5, 6, 24) });
  g.translate(0, 0, -(dicke - fase * 2) / 2);
  return this.add(g, f, mx(x, y, z, o), o);
};
/* Rohr entlang Punkten */
Bau.prototype.r = function (pts, rad, f, o) {
  o = o || {};
  var c = new T.CatmullRomCurve3(pts.map(function (q) { return new T.Vector3(q[0], q[1], q[2]); }));
  var g = new T.TubeGeometry(c, sg(o.seg || 10, 12, 64), rad, sg(o.rad || 6, 8, 24), false);
  // Enden schließen (kleine Kuppen), damit Rohre nicht hohl wirken
  this.add(g, f, null, o);
  if (!o.offen) { var a = c.getPoint(0), b = c.getPoint(1); this.k(rad, a.x, a.y, a.z, f, { rau: o.rau, met: o.met, seg: 6, ringe: 4 }); this.k(rad, b.x, b.y, b.z, f, { rau: o.rau, met: o.met, seg: 6, ringe: 4 }); }
  return this;
};
/* gestreifte Kugel (Melone, Kürbis): Mitte */
Bau.prototype.streifen = function (r, x, y, z, f1, f2, n, o) {
  o = o || {};
  var je = Math.max(2, Math.ceil(sg(n * 3, n * 2, 160) / n)), ringe = sg(o.ringe || 8, 12, 32);
  for (var i = 0; i < n; i++) {
    var g = new T.SphereGeometry(r, je, ringe, i * PI * 2 / n, PI * 2 / n);
    this.add(g, i % 2 ? f2 : f1, mx(x, y, z, o), o);
  }
  return this;
};
Bau.prototype.fertig = function () {
  var g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3));
  g.setAttribute('extra', new T.Float32BufferAttribute(this.ext, 4));
  g.setAttribute('mat', new T.Float32BufferAttribute(this.mat, 2));
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
};
L.Bau = Bau;

function stern(n, ra, ri) {
  var s = new T.Shape();
  for (var i = 0; i <= n * 2; i++) {
    var a = PI / 2 + i * PI / n, r = i % 2 ? ri : ra;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r); else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return s;
}
function rad4(B, x, y, z, r, b, f) { // 4 Räder (Achse entlang z), Fahrzeug entlang x
  [[x, z], [-x, z], [x, -z], [-x, -z]].forEach(function (q) { B.z(r, r, b, q[0], y - b / 2 + r, q[1] > 0 ? q[1] : q[1], f || F.schwarz, { rx: PI / 2, seg: 10 }); });
}

/* ---------- Katalog ----------
   typ: { bau(B), form:'box'|'kugel'|'zyl', farben:[Tönungen], laut:'weich'|'holz'|'metall'|'stein'|'glas'|'riesig', wert:1 } */
var K = L.TYPEN = L.TYPEN || {};
function typ(key, def) { def.key = key; K[key] = def; }

var LAUB = [0x5cb85c, 0x4caf50, 0x7cb342, 0x43a047];

/* ===== Natur (überall) ===== */
typ('baum', { form: 'zyl', farben: LAUB, laut: 'holz', bau: function (B) {
  B.z(0.22, 0.32, 2.4, 0, 0, 0, F.braun, { seg: 6 });
  B.i(1.5, 0, 3.4, 0, W, { beule: 0.14, frei: 3 }); B.i(1.0, 0.75, 2.9, 0.3, W, { beule: 0.14, frei: 3 }); B.i(1.05, -0.65, 3.0, -0.35, W, { beule: 0.14, frei: 3 });
} });
typ('obstbaum', { form: 'zyl', farben: LAUB, laut: 'holz', bau: function (B) {
  B.z(0.25, 0.34, 2.2, 0, 0, 0, F.braun, { seg: 6 });
  B.i(1.7, 0, 3.4, 0, W, { beule: 0.13, frei: 3 });
  for (var i = 0; i < 9; i++) { var a = i * 2.4, h = 2.6 + (i % 3) * 0.7; B.k(0.2, Math.cos(a) * 1.45, h, Math.sin(a) * 1.45, i % 4 ? F.rot : F.gelb, { seg: 6, ringe: 4 }); }
} });
typ('tanne', { form: 'zyl', farben: [0x2e7d32, 0x388e3c, 0x1b5e20], laut: 'holz', bau: function (B) {
  B.z(0.18, 0.26, 1.2, 0, 0, 0, F.braun, { seg: 6 });
  B.z(0, 1.6, 2.4, 0, 0.9, 0, W, { seg: 7 }); B.z(0, 1.25, 2.0, 0, 2.1, 0, W, { seg: 7 }); B.z(0, 0.9, 1.6, 0, 3.1, 0, W, { seg: 7 });
} });
typ('busch', { form: 'kugel', farben: LAUB, laut: 'weich', bau: function (B) {
  B.i(0.8, 0, 0.62, 0, W, { sy: 0.8, beule: 0.15, frei: 3 }); B.i(0.6, 0.62, 0.5, 0.2, W, { beule: 0.15, frei: 3 }); B.i(0.55, -0.55, 0.45, -0.22, W, { beule: 0.15, frei: 3 });
} });
typ('hecke', { form: 'box', farben: LAUB, laut: 'weich', bau: function (B) {
  B.q(4, 1.2, 1, 0, 0, 0, W); B.i(0.6, -1.4, 1.15, 0, W, { sy: 0.5 }); B.i(0.6, 0, 1.2, 0, W, { sy: 0.5 }); B.i(0.6, 1.4, 1.15, 0, W, { sy: 0.5 });
} });
typ('stein', { form: 'kugel', farben: [0xa8a29a, 0x9b958c, 0xbdb6aa], laut: 'stein', bau: function (B) {
  B.i(1, 0, 0.55, 0, W, { sy: 0.6, beule: 0.2, frei: 1.6, rau: 0.9 }); B.i(0.55, 0.7, 0.3, 0.3, W, { sy: 0.6, beule: 0.22, frei: 1.8, rau: 0.9 });
} });
typ('palme', { form: 'zyl', farben: LAUB, laut: 'holz', bau: function (B) {
  B.r([[0, 0, 0], [0.25, 2, 0], [0.7, 4, 0], [1.1, 5.6, 0]], 0.26, 0x9c7a4f, { seg: 8 });
  for (var i = 0; i < 7; i++) { var a = i * PI * 2 / 7; B.k(1, 1.1 + Math.cos(a) * 1.3, 5.5, Math.sin(a) * 1.3, W, { sx: 1.6, sy: 0.12, sz: 0.45, ry: -a, rz: -0.35 }); }
  B.k(0.22, 1.0, 5.3, 0.2, 0x6d4c2f); B.k(0.22, 1.25, 5.3, -0.15, 0x6d4c2f); B.k(0.22, 0.9, 5.35, -0.2, 0x6d4c2f);
} });
typ('zaun', { form: 'box', farben: [0xffffff, 0xd2a96a, 0xb07a45], laut: 'holz', bau: function (B) {
  [-1.9, -0.63, 0.63, 1.9].forEach(function (x) { B.q(0.14, 1.15, 0.14, x, 0, 0, W); });
  B.q(4, 0.12, 0.08, 0, 0.38, 0.06, W); B.q(4, 0.12, 0.08, 0, 0.82, 0.06, W);
} });
typ('bank', { form: 'box', farben: [0xb07a45, 0x7c4f2a, 0x2e7d32], laut: 'holz', bau: function (B) {
  B.q(2, 0.1, 0.62, 0, 0.45, 0, W); B.q(2, 0.42, 0.08, 0, 0.6, -0.28, W, { rx: -0.15 });
  B.q(0.1, 0.45, 0.55, -0.85, 0, 0, F.dunkelgrau); B.q(0.1, 0.45, 0.55, 0.85, 0, 0, F.dunkelgrau);
} });
typ('laterne', { form: 'zyl', laut: 'metall', bau: function (B) {
  B.z(0.07, 0.1, 4, 0, 0, 0, F.dunkelgrau, { seg: 6 }); B.z(0.25, 0.3, 0.12, 0, 0, 0, F.dunkelgrau, { seg: 6 });
  B.z(0.2, 0.26, 0.45, 0, 3.55, 0, F.lampe, { seg: 6, leucht: 1 }); B.z(0.05, 0.32, 0.22, 0, 4.0, 0, F.dunkelgrau, { seg: 6 });
} });
typ('pilz', { form: 'zyl', farben: [0xe53935, 0xd84315, 0xc49a6c], laut: 'weich', bau: function (B) {
  B.z(0.14, 0.18, 0.5, 0, 0, 0, F.creme, { seg: 6 });
  B.k(0.46, 0, 0.5, 0, W, { sy: 0.6, thL: PI / 2, seg: 9 });
  B.k(0.07, 0.2, 0.74, 0.1, F.weiss, { seg: 4, ringe: 3 }); B.k(0.06, -0.18, 0.72, 0.16, F.weiss, { seg: 4, ringe: 3 }); B.k(0.06, 0.02, 0.77, -0.22, F.weiss, { seg: 4, ringe: 3 });
} });
typ('blume', { form: 'zyl', farben: [0xec407a, 0xffeb3b, 0xab47bc, 0xff7043, 0x42a5f5, 0xffffff], laut: 'weich', bau: function (B) {
  B.z(0.03, 0.03, 0.8, 0, 0, 0, F.gruen, { seg: 4 });
  for (var i = 0; i < 5; i++) { var a = i * PI * 2 / 5; B.k(0.12, Math.cos(a) * 0.13, 0.85, Math.sin(a) * 0.13, W, { seg: 5, ringe: 4, sy: 0.4 }); }
  B.k(0.08, 0, 0.88, 0, F.gelb, { seg: 5, ringe: 4 }); B.k(0.1, 0.08, 0.35, 0, F.gruen, { sx: 1.8, sy: 0.3, seg: 4, ringe: 3 });
} });
typ('blumentopf', { form: 'zyl', farben: LAUB, laut: 'stein', bau: function (B) {
  B.z(0.42, 0.3, 0.6, 0, 0, 0, 0xc0663e, { seg: 8 }); B.i(0.45, 0, 0.8, 0, W, { detail: 1, sy: 0.8 });
} });

/* ===== Obst & Picknick ===== */
typ('kirsche', { form: 'kugel', laut: 'weich', wert: 1, rau: 0.18, bau: function (B) {
  B.k(0.18, -0.13, 0.18, 0, F.dunkelrot, { seg: 8 }); B.k(0.18, 0.13, 0.18, 0.05, F.dunkelrot, { seg: 8 });
  B.r([[-0.13, 0.32, 0], [0, 0.62, 0.02], [0.13, 0.32, 0.05]], 0.022, 0x5d7a2a, { rad: 3, seg: 6 });
} });
typ('beere', { form: 'kugel', farben: [0x3949ab, 0x283593, 0x6a1b9a], laut: 'weich', rau: 0.45, bau: function (B) {
  B.k(0.13, 0, 0.13, 0, W, { seg: 7, ringe: 5 }); B.k(0.04, 0, 0.255, 0, 0x1a237e, { seg: 4, ringe: 3 });
} });
typ('erdbeere', { form: 'kugel', laut: 'weich', bau: function (B) {
  B.l([[0, 0], [0.06, 0.02], [0.15, 0.11], [0.21, 0.25], [0.21, 0.36], [0.14, 0.43], [0, 0.44]], 0, 0, 0, F.rot, { seg: 10, weich: true, rau: 0.3 });
  [[0.07, 0.115], [0.14, 0.17], [0.21, 0.205], [0.28, 0.214], [0.35, 0.2]].forEach(function (ring, j) {
    for (var s = 0; s < 7; s++) { var sa = s * PI * 2 / 7 + j * 0.45; B.k(0.01, Math.cos(sa) * (ring[1] - 0.002), ring[0], Math.sin(sa) * (ring[1] - 0.002), 0xffe8a0, { roh: true, seg: 4, ringe: 3, sy: 1.5 }); }
  });
  B.e(stern(7, 0.21, 0.07), 0.025, 0, 0.43, 0, 0x2e9d3a, { rx: -PI / 2, rau: 0.6 }); B.z(0.018, 0.022, 0.12, 0, 0.43, 0, 0x2e7d32);
} });
typ('traube', { form: 'kugel', farben: [0x8bc34a, 0x7b1fa2, 0x6a1b9a, 0xaed581], laut: 'weich', rau: 0.28, bau: function (B) {
  var reihen = [[0.75, 1], [0.62, 3], [0.48, 4], [0.34, 3], [0.2, 2], [0.08, 1]];
  reihen.forEach(function (rr, j) { for (var i = 0; i < rr[1]; i++) { var a = i * PI * 2 / rr[1] + j; var rad = rr[1] > 1 ? 0.12 + rr[1] * 0.02 : 0; B.k(0.11, Math.cos(a) * rad, rr[0], Math.sin(a) * rad, W, { seg: 6, ringe: 5 }); } });
  B.z(0.025, 0.025, 0.2, 0, 0.82, 0, 0x6d4c2f, { seg: 3 });
} });
typ('apfel', { form: 'kugel', farben: [0xe53935, 0xc62828, 0x8bc34a, 0xfbc02d, 0xef5350], laut: 'weich', rau: 0.32, bau: function (B) {
  B.l([[0, 0.05], [0.1, 0.015], [0.24, 0.02], [0.35, 0.12], [0.4, 0.3], [0.37, 0.46], [0.26, 0.57], [0.12, 0.59], [0.03, 0.53], [0, 0.52]], 0, 0, 0, W, { seg: 12, weich: true });
  B.z(0.02, 0.025, 0.16, 0, 0.53, 0, 0x6d4c2f, { seg: 3 }); B.k(0.09, 0.09, 0.67, 0, F.gruen, { sx: 1.7, sy: 0.3, seg: 5, ringe: 3 });
} });
typ('birne', { form: 'kugel', farben: [0xcddc39, 0xd4e157, 0xc0ca33, 0xffb74d], laut: 'weich', rau: 0.5, bau: function (B) {
  B.l([[0, 0.01], [0.16, 0], [0.31, 0.08], [0.36, 0.24], [0.3, 0.44], [0.2, 0.6], [0.15, 0.75], [0.09, 0.86], [0.02, 0.9], [0, 0.9]], 0, 0, 0, W, { seg: 12, weich: true });
  B.z(0.02, 0.025, 0.14, 0, 0.88, 0, 0x6d4c2f, { seg: 3 });
} });
typ('orange', { form: 'kugel', laut: 'weich', rau: 0.5, bau: function (B) {
  B.i(0.4, 0, 0.4, 0, F.orange, { beule: 0.014, frei: 16 }); B.k(0.05, 0, 0.79, 0, 0x7cb342, { seg: 6, ringe: 4, sx: 1.4, sy: 0.4 });
} });
typ('zitrone', { form: 'kugel', laut: 'weich', rau: 0.45, bau: function (B) {
  B.i(0.3, 0, 0.3, 0, 0xfff176, { sx: 1.35, beule: 0.012, frei: 16 }); B.k(0.06, 0.42, 0.3, 0, 0xfdd835, { seg: 4, ringe: 3 }); B.k(0.06, -0.42, 0.3, 0, 0xfdd835, { seg: 4, ringe: 3 });
} });
typ('pfirsich', { form: 'kugel', laut: 'weich', rau: 0.88, bau: function (B) {
  B.k(0.36, 0, 0.36, 0, 0xffab76, { seg: 10 }); B.k(0.12, 0.08, 0.74, 0, F.gruen, { sx: 1.6, sy: 0.3, seg: 5, ringe: 3 });
} });
typ('kiwi', { form: 'kugel', laut: 'weich', rau: 0.95, bau: function (B) { B.k(0.25, 0, 0.25, 0, 0x8d6e3f, { sx: 1.3, seg: 8 }); } });
typ('banane', { form: 'box', laut: 'weich', rau: 0.5, bau: function (B) {
  B.r([[-0.72, 0.42, 0], [-0.38, 0.19, 0], [0, 0.14, 0], [0.38, 0.19, 0], [0.72, 0.42, 0]], 0.14, 0xffe14d, { seg: 10, rad: 6 });
  B.k(0.06, -0.74, 0.44, 0, 0x5d4037, { seg: 4, ringe: 3 }); B.k(0.05, 0.74, 0.44, 0, 0x5d4037, { seg: 4, ringe: 3 });
} });
typ('ananas', { form: 'zyl', laut: 'weich', bau: function (B) {
  B.l([[0, 0], [0.3, 0.03], [0.43, 0.3], [0.44, 0.75], [0.34, 1.08], [0.12, 1.18], [0, 1.18]], 0, 0, 0, 0xc99a2e, { seg: 9, weich: true, rau: 0.8 });
  for (var i = 0; i < 6; i++) { var a = i * PI / 3; B.z(0, 0.09, 0.65, Math.cos(a) * 0.08, 1.08, Math.sin(a) * 0.08, 0x43a047, { seg: 4, rx: Math.sin(a) * 0.5, rz: -Math.cos(a) * 0.5 }); }
  B.z(0, 0.08, 0.8, 0, 1.1, 0, 0x2e7d32, { seg: 4 });
} });
typ('melone', { form: 'kugel', laut: 'weich', rau: 0.38, bau: function (B) {
  B.streifen(1, 0, 0.9, 0, 0x2e7d32, 0x66bb6a, 12, { sx: 0.9, sy: 1.3, rz: PI / 2 });
} });
typ('honigmelone', { form: 'kugel', laut: 'weich', rau: 0.6, bau: function (B) { B.streifen(0.7, 0, 0.7, 0, 0xf2e394, 0xe6d27a, 10, {}); } });
typ('kokosnuss', { form: 'kugel', laut: 'holz', rau: 0.95, bau: function (B) { B.i(0.45, 0, 0.45, 0, 0x6d4c2f, { beule: 0.12, frei: 4 }); B.k(0.05, 0.12, 0.85, 0.1, 0x3e2a1a, { roh: true, seg: 6, ringe: 4 }); B.k(0.05, -0.05, 0.88, 0.14, 0x3e2a1a, { roh: true, seg: 6, ringe: 4 }); B.k(0.05, 0.03, 0.86, -0.1, 0x3e2a1a, { roh: true, seg: 6, ringe: 4 }); } });
typ('muffin', { form: 'zyl', farben: [0xf8bbd0, 0x90caf9, 0xfff59d, 0xc5e1a5], laut: 'weich', bau: function (B) {
  B.l([[0, 0], [0.27, 0], [0.36, 0.36], [0, 0.36]], 0, 0, 0, W, { seg: 10 });
  B.k(0.4, 0, 0.36, 0, 0x8d5a2b, { sy: 0.65, thL: PI / 2, seg: 10 }); B.k(0.09, 0, 0.62, 0, F.rot, { seg: 5, ringe: 4 });
} });
typ('becher', { form: 'zyl', rau: 0.2, farben: [0xef5350, 0x42a5f5, 0x66bb6a, 0xffca28, 0xab47bc], laut: 'weich', bau: function (B) {
  B.z(0.3, 0.24, 0.8, 0, 0, 0, W, { seg: 10 }); B.z(0.27, 0.27, 0.02, 0, 0.79, 0, 0x6d3a1f, { seg: 10 });
  B.z(0.012, 0.012, 0.6, 0.12, 0.6, 0, F.weiss, { seg: 3, rz: 0.2 });
} });
typ('flasche', { form: 'zyl', rau: 0.2, farben: [0xff7043, 0x66bb6a, 0xffca28, 0xec407a], laut: 'glas', bau: function (B) {
  B.l([[0, 0], [0.25, 0], [0.27, 0.05], [0.27, 0.92], [0.12, 1.22], [0.1, 1.45], [0, 1.45]], 0, 0, 0, W, { seg: 9 });
  B.z(0.12, 0.12, 0.12, 0, 1.42, 0, F.weiss, { seg: 8 }); B.z(0.28, 0.28, 0.35, 0, 0.35, 0, F.weiss, { seg: 9 });
} });
typ('teller', { form: 'zyl', rau: 0.2, laut: 'glas', bau: function (B) {
  B.z(0.75, 0.55, 0.1, 0, 0, 0, F.weiss, { seg: 14 }); B.k(0.18, 0.2, 0.2, 0.1, F.rot, { seg: 6 }); B.k(0.14, -0.2, 0.16, -0.1, F.orange, { seg: 6 });
} });
typ('kuchen', { form: 'zyl', farben: [0xfff8e1, 0xf8bbd0, 0x8d5a2b], laut: 'weich', bau: function (B) {
  B.z(1, 1, 0.55, 0, 0, 0, 0xe8b56a, { seg: 16 }); B.z(1.04, 1.04, 0.16, 0, 0.55, 0, W, { seg: 16 });
  for (var i = 0; i < 6; i++) { var a = i * PI / 3; B.k(0.13, Math.cos(a) * 0.7, 0.8, Math.sin(a) * 0.7, F.dunkelrot, { seg: 6 }); }
  B.k(0.16, 0, 0.82, 0, F.rot, { seg: 6 });
} });
typ('korb', { form: 'box', laut: 'holz', bau: function (B) {
  B.q(2.6, 1.35, 1.7, 0, 0, 0, 0xc49a5a); B.q(2.65, 0.14, 1.75, 0, 0.5, 0, 0xa87d3d); B.q(2.65, 0.14, 1.75, 0, 1.0, 0, 0xa87d3d);
  B.t(1.0, 0.07, 0, 1.35, 0, 0x8d6230, { bogen: PI, segR: 8, segT: 4 });
  B.q(1.6, 0.12, 1.2, 0.3, 1.35, 0.1, 0xe53935, { ry: 0.3 });
} });
typ('kuehlbox', { form: 'box', farben: [0x1e88e5, 0xe53935, 0x43a047], laut: 'metall', bau: function (B) {
  B.q(2.4, 1.3, 1.5, 0, 0, 0, W); B.q(2.5, 0.3, 1.6, 0, 1.3, 0, F.weiss); B.q(1.2, 0.12, 0.14, 0, 1.68, 0, F.weiss);
  B.q(0.14, 0.4, 0.14, -0.55, 1.6, 0, F.weiss); B.q(0.14, 0.4, 0.14, 0.55, 1.6, 0, F.weiss);
} });
typ('picknicktisch', { form: 'box', laut: 'holz', bau: function (B) {
  B.q(8, 0.35, 3, 0, 3.6, 0, F.holz); B.q(8, 0.3, 1, 0, 2.0, 2.6, F.holz); B.q(8, 0.3, 1, 0, 2.0, -2.6, F.holz);
  [-3.2, 3.2].forEach(function (x) {
    B.q(0.35, 3.6, 0.35, x, 0, 1.0, F.dunkelholz); B.q(0.35, 3.6, 0.35, x, 0, -1.0, F.dunkelholz);
    B.q(0.35, 2.0, 0.35, x, 0, 2.6, F.dunkelholz); B.q(0.35, 2.0, 0.35, x, 0, -2.6, F.dunkelholz); B.q(0.3, 0.3, 5.6, x, 1.0, 0, F.dunkelholz);
  });
  B.q(3, 0.06, 2.6, -1.5, 3.95, 0, 0xe53935); B.q(1.5, 0.065, 1.3, -2.25, 3.96, 0.65, F.weiss); B.q(1.5, 0.065, 1.3, -0.75, 3.96, -0.65, F.weiss);
} });
typ('schirm', { form: 'zyl', farben: [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047, 0xff7043, 0xab47bc], laut: 'holz', bau: function (B) {
  B.z(0.6, 0.7, 0.3, 0, 0, 0, F.dunkelgrau, { seg: 8 }); B.z(0.08, 0.08, 8.6, 0, 0, 0, F.weiss, { seg: 5 });
  B.z(0, 4.5, 1.5, 0, 7.4, 0, W, { seg: 8 }); B.z(4.52, 4.52, 0.25, 0, 7.3, 0, F.weiss, { seg: 8 });
} });
typ('klappstuhl', { form: 'box', farben: [0x1e88e5, 0xe53935, 0x43a047, 0xfdd835], laut: 'holz', bau: function (B) {
  B.q(2, 0.15, 2, 0, 1.9, 0, W); B.q(2, 2.2, 0.15, 0, 2.0, -1.0, W, { rx: -0.2 });
  [[-0.9, 0.9], [0.9, 0.9], [-0.9, -0.9], [0.9, -0.9]].forEach(function (q) { B.q(0.15, 2, 0.15, q[0], 0, q[1], F.hellgrau); });
  B.q(0.12, 0.12, 2, -0.95, 2.6, 0, F.hellgrau); B.q(0.12, 0.12, 2, 0.95, 2.6, 0, F.hellgrau);
} });
typ('fahrrad', { form: 'box', farben: [0xe53935, 0x1e88e5, 0x43a047, 0xfdd835, 0x212121], laut: 'metall', bau: function (B) {
  B.t(1.25, 0.11, -1.95, 1.36, 0, F.schwarz, { segR: 16, segT: 4 }); B.t(1.25, 0.11, 1.95, 1.36, 0, F.schwarz, { segR: 16, segT: 4 });
  B.r([[-1.95, 1.36, 0], [-0.4, 1.4, 0], [0.9, 2.9, 0]], 0.1, W, { rad: 4, seg: 4 });
  B.r([[-0.4, 1.4, 0], [-0.7, 3.0, 0]], 0.1, W, { rad: 4, seg: 2 }); B.r([[-0.7, 2.85, 0], [0.9, 2.9, 0], [1.95, 1.36, 0]], 0.1, W, { rad: 4, seg: 4 });
  B.r([[-1.95, 1.36, 0], [-0.7, 2.85, 0]], 0.08, W, { rad: 4, seg: 2 });
  B.q(0.7, 0.16, 0.35, -0.75, 3.05, 0, F.schwarz); B.q(0.12, 0.12, 1.4, 1.05, 3.25, 0, F.schwarz);
} });
typ('ball', { form: 'kugel', farben: [0xe53935, 0x1e88e5, 0xfdd835, 0xff7043, 0x43a047], laut: 'weich', rau: 0.3, bau: function (B) {
  B.k(1, 0, 1, 0, W, { seg: 12, ringe: 8 }); B.t(1.01, 0.07, 0, 1, 0, F.weiss, { segR: 16, segT: 3 }); B.t(1.01, 0.07, 0, 1, 0, F.weiss, { segR: 16, segT: 3, rx: PI / 2 });
} });
typ('gieskanne', { form: 'zyl', farben: [0x43a047, 0x1e88e5, 0xe53935], laut: 'metall', bau: function (B) {
  B.z(0.7, 0.75, 1.4, 0, 0, 0, W, { seg: 10 }); B.r([[0.6, 0.3, 0], [1.3, 1.1, 0], [1.6, 1.6, 0]], 0.1, W, { rad: 5, seg: 5 });
  B.z(0.22, 0.12, 0.2, 1.62, 1.55, 0, W, { seg: 6, rz: -0.6 }); B.t(0.5, 0.07, -0.25, 1.4, 0, W, { bogen: PI, segR: 8, segT: 4 });
} });
typ('gartenhaus', { form: 'box', farben: [0xb07a45, 0x8d6e63, 0x6d9c58, 0xd9c49a], laut: 'holz', bau: function (B) {
  B.q(14, 9, 10, 0, 0, 0, W, { fenster: [4.5, 3.5] }); B.d(15.4, 4.5, 11.4, 0, 9, 0, F.dach);
  B.q(2.6, 6, 0.2, 0, 0, 5.05, F.dunkelholz); B.q(1.6, 1.6, 0.25, 4, 4.5, 5.05, F.weiss);
} });
typ('riesenmelone', { form: 'kugel', laut: 'riesig', wert: 3, rau: 0.38, boss: 'la sandía gigante', bau: function (B) {
  B.streifen(7, 0, 6.2, 0, 0x2e7d32, 0x7cc46a, 16, { sx: 0.88, sy: 1.25, rz: PI / 2, ringe: 10 });
  B.r([[-8.8, 6.2, 0], [-9.6, 7.0, 0], [-9.4, 7.8, 0.4]], 0.35, 0x6d4c2f, { rad: 5, seg: 5 });
} });

/* ===== Strand ===== */
typ('muschel', { form: 'kugel', farben: [0xffe0b2, 0xf8bbd0, 0xffffff, 0xffcc80], laut: 'stein', bau: function (B) {
  for (var i = 0; i < 10; i++) B.k(0.42, 0, 0, 0, i % 2 ? W : 0xfff3e0, { sx: 1.1, sy: 0.55, thL: PI / 2, seg: 2, ringe: 5, phi0: i * PI / 5, phiL: PI / 5 });
  B.q(0.3, 0.1, 0.16, 0, 0, -0.44, W);
} });
typ('seestern', { form: 'box', farben: [0xff7043, 0xe53935, 0xab47bc, 0xffa726], laut: 'weich', bau: function (B) {
  B.e(stern(5, 0.7, 0.27), 0.16, 0, 0.08, 0, W, { rx: -PI / 2 });
} });
typ('eimer', { form: 'zyl', farben: [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047, 0xec407a], laut: 'weich', bau: function (B) {
  B.z(0.58, 0.44, 0.95, 0, 0, 0, W, { seg: 10 }); B.z(0.52, 0.52, 0.03, 0, 0.9, 0, F.sand, { seg: 10 });
  B.t(0.55, 0.035, 0, 0.95, 0, F.weiss, { bogen: PI, segR: 8, segT: 3 });
} });
typ('schaufel', { form: 'box', farben: [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047], laut: 'weich', bau: function (B) {
  B.q(1.1, 0.08, 0.12, -0.3, 0.05, 0, W); B.q(0.6, 0.1, 0.5, 0.45, 0.04, 0, W); B.q(0.18, 0.12, 0.3, -0.85, 0.04, 0, W);
} });
typ('flipflop', { form: 'box', farben: [0xec407a, 0x29b6f6, 0xffca28, 0x66bb6a], laut: 'weich', bau: function (B) {
  B.q(0.48, 0.09, 1.2, 0, 0, 0, W); B.r([[-0.2, 0.08, -0.1], [0, 0.22, -0.3], [0.2, 0.08, -0.1]], 0.03, F.weiss, { rad: 3, seg: 4 });
} });
typ('sandburg', { form: 'box', laut: 'stein', bau: function (B) {
  var s = 0xe3c27c, s2 = 0xd4b06a;
  B.q(3.2, 1.1, 3.2, 0, 0, 0, s); [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]].forEach(function (q) { B.z(0.5, 0.55, 1.8, q[0], 0, q[1], s2, { seg: 8 }); B.z(0, 0.55, 0.6, q[0], 1.8, q[1], s, { seg: 8 }); });
  B.z(0.8, 0.9, 2.5, 0, 0.8, 0, s2, { seg: 10 }); B.z(0, 0.9, 0.8, 0, 3.3, 0, s, { seg: 10 });
  B.z(0.03, 0.03, 0.9, 0, 4.0, 0, F.weiss, { seg: 3 }); B.q(0.5, 0.3, 0.04, 0.26, 4.55, 0, F.rot);
} });
typ('surfbrett', { form: 'box', farben: [0xffca28, 0x29b6f6, 0xec407a, 0x66bb6a, 0xffffff], laut: 'holz', bau: function (B) {
  B.k(1, 0, 0.13, 0, W, { sx: 0.48, sy: 0.12, sz: 3, seg: 10 }); B.q(0.08, 0.03, 4.8, 0, 0.24, 0, F.rot);
} });
typ('strandkorb', { form: 'box', farben: [0x1e88e5, 0xe53935, 0x43a047, 0xffffff], laut: 'holz', bau: function (B) {
  var korb = 0xd9b77a;
  B.q(5, 2.4, 3.2, 0, 0, 0, korb); B.q(4.4, 0.4, 2.2, 0, 2.4, 0.4, W); B.q(5, 3.6, 0.9, 0, 2.4, -1.15, korb);
  B.q(0.45, 3.2, 2.6, -2.27, 2.4, -0.2, korb); B.q(0.45, 3.2, 2.6, 2.27, 2.4, -0.2, korb);
  B.q(5.1, 0.55, 2.7, 0, 5.6, -0.4, korb, { rx: 0.25 }); B.q(4.2, 2.8, 0.1, 0, 2.8, -0.65, W);
} });
typ('liege', { form: 'box', farben: [0x1e88e5, 0xe53935, 0xffca28, 0x66bb6a], laut: 'holz', bau: function (B) {
  B.q(1.9, 0.18, 4.4, 0, 0.6, 0.6, W); B.q(1.9, 0.18, 2.1, 0, 1.2, -2.45, W, { rx: 0.55 });
  [[-0.85, 2.5], [0.85, 2.5], [-0.85, -1.4], [0.85, -1.4]].forEach(function (q) { B.q(0.12, 0.65, 0.12, q[0], 0, q[1], F.weiss); });
} });
typ('eiswagen', { form: 'box', rau: 0.26, met: 0.2, farben: [0xf8bbd0, 0xb3e5fc, 0xfff9c4, 0xc8e6c9], laut: 'metall', bau: function (B) {
  B.q(10, 4.8, 5.4, 0, 1.0, 0, W, { fenster: [6, 2.6] }); B.q(10.4, 0.4, 5.8, 0, 5.8, 0, F.weiss);
  B.q(0.2, 1.4, 4.6, 5.1, 2.6, 0, F.glas); rad4(B, 3.4, 0, 2.45, 1.0, 0.7);
  B.z(1.4, 0.15, 3, 0, 6.2, 0, F.waffel, { seg: 8 }); B.k(1.5, 0, 9.4, 0, F.rosa, { seg: 10 }); B.k(0.35, 0, 10.9, 0, F.rot, { seg: 6 });
} });
typ('rettungsturm', { form: 'box', laut: 'holz', bau: function (B) {
  [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]].forEach(function (q) { B.q(0.45, 7, 0.45, q[0], 0, q[1], F.weiss); });
  B.q(6, 0.4, 6, 0, 7, 0, F.holz); B.q(5, 3.8, 5, 0, 7.4, 0, F.rot, { fenster: [3.8, 2.5] }); B.d(5.8, 1.8, 5.8, 0, 11.2, 0, F.weiss);
  B.q(0.5, 7, 0.2, 0, 0, 3.4, F.holz, { rx: 0.3 }); B.z(0.04, 0.04, 2.5, 2.6, 11.5, 2.6, F.weiss, { seg: 3 }); B.q(1.2, 0.7, 0.05, 3.2, 13.3, 2.6, F.rot);
} });
typ('strandhuette', { form: 'box', farben: [0xb3e5fc, 0xf8bbd0, 0xfff59d, 0xc8e6c9, 0xffffff], laut: 'holz', bau: function (B) {
  B.q(10, 7, 9, 0, 0, 0, W, { fenster: [3.5, 2.6] }); B.d(11, 3.2, 10, 0, 7, 0, 0x5d8aa8); B.q(2.2, 4.5, 0.2, 0, 0, 4.55, F.weiss);
} });
typ('boot', { form: 'box', farben: [0xffffff, 0xe53935, 0x1e88e5, 0xfdd835], laut: 'holz', bau: function (B) {
  B.q(9, 1.8, 4, 0, 0, 0, W); B.z(2.31, 2.31, 1.8, 5.65, 0, 0, W, { seg: 3, ry: PI / 2 });
  B.q(8.4, 0.2, 3.5, 0, 1.6, 0, F.holz); B.q(0.4, 0.3, 3.6, -1.5, 1.6, 0, F.dunkelholz); B.q(0.4, 0.3, 3.6, 2.2, 1.6, 0, F.dunkelholz);
  B.q(9.1, 0.3, 4.1, 0, 0.5, 0, F.dunkelblau);
} });
typ('leuchtturm', { form: 'zyl', laut: 'riesig', wert: 3, passt: 0.92, boss: 'el faro', bau: function (B) {   // passt: mit Wärterhaus so breit wie sein Körper – vorher blieb er am Rand hängen
  B.q(10, 5, 8, -7, 0, 0, F.weiss, { fenster: [5, 3] }); B.d(10.6, 3, 8.6, -7, 5, 0, F.dach);
  for (var i = 0; i < 6; i++) { var r1 = 4.5 - i * 0.22, r2 = 4.5 - (i + 1) * 0.22; B.z(r2, r1, 5, 0, i * 5, 0, i % 2 ? F.rot : F.weiss, { seg: 14 }); }
  B.z(4.1, 4.1, 0.6, 0, 30, 0, F.dunkelgrau, { seg: 14 }); B.z(2.6, 2.6, 4, 0, 30.6, 0, F.lampe, { seg: 12, leucht: 1 });
  B.z(0, 3.2, 3, 0, 34.6, 0, F.rot, { seg: 12 }); B.k(0.5, 0, 37.8, 0, F.dunkelgrau);
} });

/* ===== Bauernhof ===== */
typ('karotte', { form: 'box', laut: 'weich', bau: function (B) {
  B.z(0.3, 0.02, 1.5, 0, 0.3 - 0.75, 0, F.orange, { seg: 7, rz: PI / 2 });
  B.z(0, 0.07, 0.7, -0.95, 0.35, 0, F.gruen, { seg: 3, rz: 1.3 }); B.z(0, 0.07, 0.6, -0.95, 0.35, 0.1, F.gruen, { seg: 3, rz: 1.0, rx: 0.4 });
} });
typ('kohl', { form: 'kugel', farben: [0x7cb342, 0x9ccc65, 0x6a1b9a], laut: 'weich', bau: function (B) {
  B.i(0.62, 0, 0.6, 0, W, { detail: 1 }); B.i(0.48, 0, 0.82, 0, 0xc5e1a5, { detail: 1 });
} });
typ('kuerbis', { form: 'kugel', farben: [0xff8f00, 0xffa000, 0xf57c00, 0xfff3c4], laut: 'weich', bau: function (B) {
  B.streifen(0.8, 0, 0.62, 0, W, W, 10, { sy: 0.78 }); B.z(0.08, 0.12, 0.35, 0, 1.15, 0, 0x6d8b3a, { seg: 5 });
} });
typ('mais', { form: 'zyl', laut: 'weich', bau: function (B) {
  B.z(0.05, 0.08, 2.5, 0, 0, 0, 0x7cb342, { seg: 4 });
  B.k(0.15, 0.12, 1.5, 0, F.gelb, { sy: 2.2, seg: 6 }); B.k(0.14, -0.12, 1.9, 0.05, F.gelb, { sy: 2.0, seg: 6 });
  for (var i = 0; i < 5; i++) B.k(0.5, Math.cos(i * 2.5) * 0.4, 0.8 + i * 0.35, Math.sin(i * 2.5) * 0.4, 0x8bc34a, { sx: 1.4, sy: 0.08, sz: 0.22, ry: i * 2.5, rz: -0.4 });
} });
typ('kartoffelsack', { form: 'box', laut: 'weich', bau: function (B) {
  B.k(0.65, 0, 0.72, 0, 0xc9a66b, { sx: 0.85, sy: 1.1, seg: 8 }); B.z(0.2, 0.32, 0.35, 0, 1.35, 0, 0xc9a66b, { seg: 6 }); B.t(0.22, 0.04, 0, 1.4, 0, 0x8d6230, { rx: PI / 2, segR: 8, segT: 3 });
} });
typ('milchkanne', { form: 'zyl', laut: 'metall', bau: function (B) {
  B.l([[0, 0], [0.5, 0], [0.5, 0.9], [0.3, 1.2], [0.25, 1.45], [0, 1.45]], 0, 0, 0, F.metall, { seg: 10 }); B.z(0.3, 0.3, 0.1, 0, 1.42, 0, F.dunkelgrau, { seg: 10 });
} });
typ('holzkiste', { form: 'box', farben: [0xe53935, 0xff8f00, 0x8bc34a], laut: 'holz', bau: function (B) {
  B.q(1.7, 1.0, 1.1, 0, 0, 0, F.hellholz); B.q(1.75, 0.12, 1.15, 0, 0.45, 0, F.holz);
  for (var i = 0; i < 6; i++) B.k(0.2, -0.6 + (i % 3) * 0.6, 1.08, -0.25 + Math.floor(i / 3) * 0.5, W, { seg: 6 });
} });
typ('fass', { form: 'zyl', laut: 'holz', bau: function (B) {
  B.l([[0, 0], [0.62, 0], [0.75, 0.5], [0.75, 1.1], [0.62, 1.6], [0, 1.6]], 0, 0, 0, F.holz, { seg: 10 });
  B.t(0.73, 0.04, 0, 0.35, 0, F.dunkelgrau, { rx: PI / 2, segR: 12, segT: 3 }); B.t(0.73, 0.04, 0, 1.25, 0, F.dunkelgrau, { rx: PI / 2, segR: 12, segT: 3 });
} });
typ('heuballen', { form: 'zyl', laut: 'weich', bau: function (B) {
  B.z(1.4, 1.4, 1.8, 0, 1.4 - 0.9, 0, F.heu, { seg: 12, rx: PI / 2 });
  B.t(1.41, 0.05, 0, 1.4, 0.4, 0xa1887f, { segR: 14, segT: 3 }); B.t(1.41, 0.05, 0, 1.4, -0.4, 0xa1887f, { segR: 14, segT: 3 });
} });
typ('heukiste', { form: 'box', laut: 'weich', bau: function (B) {
  B.q(2.4, 1.2, 1.4, 0, 0, 0, F.heu); B.q(0.06, 1.22, 1.42, -0.6, 0, 0, 0xa1887f); B.q(0.06, 1.22, 1.42, 0.6, 0, 0, 0xa1887f);
} });
typ('schubkarre', { form: 'box', farben: [0x43a047, 0xe53935, 0x1e88e5], laut: 'metall', bau: function (B) {
  B.q(1.8, 0.7, 1.2, 0.2, 0.55, 0, W); B.z(0.4, 0.4, 0.18, 1.25, 0, 0, F.schwarz, { rx: PI / 2, seg: 10 });
  B.q(1.8, 0.1, 0.1, -1.0, 0.6, 0.5, F.dunkelgrau); B.q(1.8, 0.1, 0.1, -1.0, 0.6, -0.5, F.dunkelgrau);
  B.q(0.1, 0.55, 0.1, -0.5, 0, 0.45, F.dunkelgrau); B.q(0.1, 0.55, 0.1, -0.5, 0, -0.45, F.dunkelgrau);
} });
typ('huehnerstall', { form: 'box', farben: [0xc0392b, 0xb07a45, 0xffffff], laut: 'holz', bau: function (B) {
  B.q(4, 2.8, 3, 0, 0.6, 0, W); B.d(4.6, 1.6, 3.6, 0, 3.4, 0, F.dunkelgrau);
  [[-1.8, -1.3], [1.8, -1.3], [-1.8, 1.3], [1.8, 1.3]].forEach(function (q) { B.q(0.25, 0.6, 0.25, q[0], 0, q[1], F.dunkelholz); });
  B.q(0.9, 1.0, 0.1, 0.8, 1.2, 1.52, F.schwarz); B.q(0.5, 0.1, 2.4, 0.8, 0.1, 2.4, F.holz, { rx: 0.45 });
} });
typ('traktor', { form: 'box', rau: 0.26, met: 0.2, farben: [0x2e7d32, 0xc62828, 0x1565c0, 0xf9a825], laut: 'metall', bau: function (B) {
  B.q(3.4, 1.4, 1.6, 0.3, 0.9, 0, W); B.q(2.0, 1.0, 1.4, 1.9, 0.9, 0, W);
  B.q(1.9, 2.0, 1.8, -0.6, 2.3, 0, F.glas); B.q(2.1, 0.2, 2.0, -0.6, 4.3, 0, W); B.z(0.1, 0.1, 1.4, 2.4, 1.9, 0.4, F.dunkelgrau, { seg: 4 });
  B.z(1.35, 1.35, 0.7, -1.1, 0, 1.25, F.schwarz, { rx: PI / 2, seg: 12 }); B.z(1.35, 1.35, 0.7, -1.1, 0, -1.25, F.schwarz, { rx: PI / 2, seg: 12 });
  B.z(0.7, 0.7, 0.5, 2.3, 0, 1.1, F.schwarz, { rx: PI / 2, seg: 10 }); B.z(0.7, 0.7, 0.5, 2.3, 0, -1.1, F.schwarz, { rx: PI / 2, seg: 10 });
  B.z(0.6, 0.6, 0.72, -1.1, 0.75, 1.25, F.gelb, { rx: PI / 2, seg: 8 }); B.z(0.6, 0.6, 0.72, -1.1, 0.75, -1.25, F.gelb, { rx: PI / 2, seg: 8 });
} });
typ('anhaenger', { form: 'box', farben: [0xc62828, 0x2e7d32, 0x8d6e63], laut: 'holz', bau: function (B) {
  B.q(5, 1.3, 2.4, 0, 0.9, 0, W); B.q(4.8, 0.5, 2.2, 0, 2.0, 0, F.heu); B.q(1.6, 0.15, 0.15, 3.2, 1.0, 0, F.dunkelgrau);
  rad4(B, 1.6, 0, 1.25, 0.6, 0.4);
} });
typ('scheune', { form: 'box', farben: [0xb71c1c, 0xa1342b, 0x8d6e63], laut: 'holz', bau: function (B) {
  B.q(18, 10, 14, 0, 0, 0, W); B.d(19.2, 7, 15.2, 0, 10, 0, 0x5f5f62);
  B.q(6, 7.5, 0.2, 0, 0, 7.05, F.weiss); B.q(5.6, 7.1, 0.25, 0, 0.2, 7.06, 0x7f1d1d);
  B.q(0.35, 7.6, 0.3, 0, 0, 7.12, F.weiss, { rz: 0.6 }); B.q(0.35, 7.6, 0.3, 0, 0, 7.12, F.weiss, { rz: -0.6 });
  B.q(2.4, 2.4, 0.25, 0, 11.5, 7.0, F.weiss);
} });
typ('silo', { form: 'zyl', laut: 'metall', bau: function (B) {
  B.z(3, 3, 18, 0, 0, 0, F.metall, { seg: 14 }); B.k(3, 0, 18, 0, 0x9aa3ab, { sy: 0.6, thL: PI / 2, seg: 14 });
  for (var i = 1; i < 6; i++) B.t(3.02, 0.08, 0, i * 3, 0, 0x8f98a0, { rx: PI / 2, segR: 16, segT: 3 });
  B.q(0.3, 18, 0.3, 3.1, 0, 0, F.dunkelgrau);
} });
typ('bauernhaus', { form: 'box', farben: [0xfff8e1, 0xffe0b2, 0xf5f5f5], laut: 'stein', bau: function (B) {
  B.q(14, 8, 10, 0, 0, 0, W, { fenster: [4, 3] }); B.d(15, 5, 11, 0, 8, 0, F.dach); B.q(1.6, 3, 0.2, 0, 0, 5.05, F.dunkelholz);
  B.q(1, 3, 1, 4, 10, 1, F.ziegel);
} });
typ('windrad', { form: 'zyl', laut: 'metall', bau: function (B) {
  B.z(0.6, 1.2, 40, 0, 0, 0, F.weiss, { seg: 10 }); B.q(3, 1.6, 1.6, 0.6, 40, 0, F.weiss); B.k(0.7, -1.0, 40.8, 0, F.hellgrau);
  for (var i = 0; i < 3; i++) { var a = i * PI * 2 / 3; B.q(0.25, 15, 0.9, -1.3, 40.8 + 7.5 * Math.cos(a) - 7.5, 7.5 * Math.sin(a), F.weiss, { rx: a }); }
} });
typ('maehdrescher', { form: 'box', rau: 0.26, met: 0.2, farben: [0x2e7d32, 0xc62828], laut: 'metall', bau: function (B) {
  B.q(7, 3.6, 3.6, 0, 1.0, 0, W); B.q(2.4, 2.2, 2.6, 2.0, 4.6, 0, F.glas); B.q(2.6, 0.2, 2.8, 2.0, 6.8, 0, W);
  B.q(2.2, 1.0, 7.6, 4.6, 0.4, 0, F.gelb); B.z(0.45, 0.45, 7.4, 4.8, 0.95, 0, 0xc49000, { rx: PI / 2, seg: 8 });
  B.z(1.4, 1.4, 0.8, 1.8, 0, 1.9, F.schwarz, { rx: PI / 2, seg: 12 }); B.z(1.4, 1.4, 0.8, 1.8, 0, -1.9, F.schwarz, { rx: PI / 2, seg: 12 });
  B.z(0.8, 0.8, 0.6, -2.6, 0, 1.6, F.schwarz, { rx: PI / 2, seg: 10 }); B.z(0.8, 0.8, 0.6, -2.6, 0, -1.6, F.schwarz, { rx: PI / 2, seg: 10 });
  B.r([[-3, 4.4, 1], [-4.5, 5.5, 1.5], [-5.5, 5.4, 1.5]], 0.3, W, { rad: 6, seg: 5 });
} });
typ('ziehbrunnen', { form: 'zyl', laut: 'stein', bau: function (B) {
  B.z(1.3, 1.4, 1.1, 0, 0, 0, F.stein, { seg: 10 }); B.z(1.05, 1.05, 0.05, 0, 1.05, 0, 0x3f6f9f, { seg: 10 });
  B.q(0.2, 2.4, 0.2, -1.2, 1.0, 0, F.holz); B.q(0.2, 2.4, 0.2, 1.2, 1.0, 0, F.holz); B.d(3.2, 1.1, 2.2, 0, 3.3, 0, F.dach);
  B.z(0.12, 0.12, 2.4, 0, 2.6, 0, F.dunkelholz, { rz: PI / 2, seg: 5 });
} });
typ('riesenkuerbis', { form: 'kugel', laut: 'riesig', wert: 3, boss: 'la calabaza gigante', bau: function (B) {
  B.streifen(7.5, 0, 5.9, 0, 0xff8f00, 0xf57c00, 14, { sy: 0.78, ringe: 10 });
  B.z(0.7, 1.1, 3, 0, 11, 0, 0x5d7a2a, { seg: 6, rz: 0.15 }); B.k(2.2, 2.2, 11.5, 0.5, 0x7cb342, { sx: 1.6, sy: 0.15, seg: 6, ringe: 3 });
} });

/* ===== Süßigkeitenland ===== */
var BUNT = [0xec407a, 0xab47bc, 0x42a5f5, 0x66bb6a, 0xffca28, 0xff7043, 0x26c6da];
typ('bonbon', { form: 'box', rau: 0.18, farben: BUNT, laut: 'weich', bau: function (B) {
  B.k(0.35, 0, 0.32, 0, W, { sx: 1.35, seg: 8 }); B.z(0, 0.28, 0.35, 0.62, 0.32 - 0.175, 0, W, { seg: 6, rz: PI / 2 }); B.z(0, 0.28, 0.35, -0.62, 0.32 - 0.175, 0, W, { seg: 6, rz: -PI / 2 });
} });
typ('lolli', { form: 'box', rau: 0.18, farben: BUNT, laut: 'weich', bau: function (B) {
  B.z(0.05, 0.05, 1.3, 0, 0, 0, F.weiss, { seg: 4 });
  B.z(0.6, 0.6, 0.18, 0, 1.75 - 0.09, 0, W, { seg: 14, rx: PI / 2 });
  B.t(0.42, 0.06, 0, 1.75, 0.1, F.weiss, { segR: 14, segT: 3 }); B.t(0.2, 0.06, 0, 1.75, 0.1, F.weiss, { segR: 10, segT: 3 });
} });
typ('gummibaer', { form: 'box', rau: 0.38, farben: [0xe53935, 0x43a047, 0xfdd835, 0xff7043, 0xffffff, 0xab47bc], laut: 'weich', bau: function (B) {
  B.k(0.32, 0, 0.42, 0, W, { sy: 1.15, seg: 8 }); B.k(0.25, 0, 0.98, 0, W, { seg: 8 });
  B.k(0.09, -0.17, 1.2, 0, W, { seg: 5, ringe: 4 }); B.k(0.09, 0.17, 1.2, 0, W, { seg: 5, ringe: 4 });
  B.k(0.1, 0.1, 0.97, 0.22, W, { seg: 5, ringe: 4 });
  B.k(0.12, -0.3, 0.55, 0.12, W, { seg: 5, ringe: 4 }); B.k(0.12, 0.3, 0.55, 0.12, W, { seg: 5, ringe: 4 });
  B.k(0.14, -0.16, 0.1, 0.12, W, { seg: 5, ringe: 4 }); B.k(0.14, 0.16, 0.1, 0.12, W, { seg: 5, ringe: 4 });
} });
typ('donut', { form: 'zyl', rau: 0.38, farben: [0xf8bbd0, 0x8d5a2b, 0xffffff, 0xb39ddb, 0x81d4fa], laut: 'weich', bau: function (B) {
  B.t(0.5, 0.26, 0, 0.26, 0, 0xe0a85a, { rx: PI / 2, segR: 14, segT: 6 }); B.t(0.5, 0.21, 0, 0.36, 0, W, { rx: PI / 2, segR: 14, segT: 6 });
  for (var i = 0; i < 9; i++) { var a = i * 0.7; B.q(0.14, 0.04, 0.04, Math.cos(a) * 0.5, 0.56, Math.sin(a) * 0.5, BUNT[i % BUNT.length], { ry: a * 2 }); }
} });
typ('cupcake', { form: 'zyl', rau: 0.38, farben: [0xf8bbd0, 0xb3e5fc, 0xfff59d, 0xd1c4e9, 0x8d5a2b], laut: 'weich', bau: function (B) {
  B.l([[0, 0], [0.34, 0], [0.44, 0.55], [0, 0.55]], 0, 0, 0, 0xffccbc, { seg: 10 });
  B.t(0.36, 0.17, 0, 0.66, 0, W, { rx: PI / 2, segR: 12, segT: 5 }); B.t(0.24, 0.15, 0, 0.86, 0, W, { rx: PI / 2, segR: 10, segT: 5 });
  B.k(0.16, 0, 1.04, 0, W, { seg: 6 }); B.k(0.1, 0, 1.24, 0, F.rot, { seg: 6 });
} });
typ('keks', { form: 'zyl', laut: 'weich', bau: function (B) {
  B.z(0.62, 0.62, 0.16, 0, 0, 0, F.keks, { seg: 12 });
  [[0.2, 0.1], [-0.25, 0.2], [0.05, -0.3], [-0.3, -0.15], [0.35, -0.2]].forEach(function (q) { B.q(0.12, 0.06, 0.12, q[0], 0.15, q[1], F.schoko); });
} });
typ('schokoriegel', { form: 'box', rau: 0.38, farben: [0xe53935, 0x1e88e5, 0xffca28, 0x43a047], laut: 'weich', bau: function (B) {
  B.q(2.1, 0.42, 0.85, 0.3, 0, 0, F.schoko); for (var i = 0; i < 4; i++) B.q(0.4, 0.08, 0.7, -0.3 + i * 0.5 + 0.3, 0.42, 0, 0x6d4428);
  B.q(1.0, 0.48, 0.9, -0.8, -0.03, 0, W); B.q(0.12, 0.5, 0.95, -1.35, -0.04, 0, W);
} });
typ('zuckerstange', { form: 'box', rau: 0.18, laut: 'weich', bau: function (B) {
  B.r([[0, 0.16, -1.8], [0, 0.16, 0.8]], 0.16, F.weiss, { rad: 6, seg: 3 });
  for (var i = 0; i < 6; i++) B.t(0.165, 0.05, 0, 0.16, -1.6 + i * 0.45, F.rot, { segR: 8, segT: 3 });
  B.t(0.5, 0.16, 0.5, 0.16, 0.8, F.weiss, { rx: PI / 2, bogen: PI, segR: 8, segT: 6 });
  B.t(0.5, 0.17, 0.5, 0.16, 0.8, F.rot, { rx: PI / 2, bogen: 0.5, segR: 3, segT: 6 }); B.t(0.5, 0.17, 0.5, 0.16, 0.8, F.rot, { rx: PI / 2, bogen: 0.5, segR: 3, segT: 6, ry: -1.6 });
} });
typ('eistuete', { form: 'box', farben: [0xf8bbd0, 0xfff9c4, 0xc8e6c9, 0x8d5a2b, 0xb3e5fc], laut: 'weich', bau: function (B) {
  B.z(0.5, 0.06, 1.6, -0.1, 0.5 - 0.8, 0, F.waffel, { seg: 8, rz: -PI / 2 });
  B.k(0.5, 0.95, 0.5, 0, W, { seg: 8 }); B.k(0.36, 1.45, 0.48, 0, W, { seg: 8 });
} });
typ('marshmallow', { form: 'zyl', farben: [0xf8bbd0, 0xffffff, 0xb3e5fc, 0xfff9c4], laut: 'weich', bau: function (B) { B.z(0.36, 0.36, 0.62, 0, 0, 0, W, { seg: 10 }); } });
typ('makrone', { form: 'zyl', farben: [0xf8bbd0, 0xc5e1a5, 0xb39ddb, 0xfff59d, 0x81d4fa], laut: 'weich', bau: function (B) {
  B.k(0.5, 0, 0.12, 0, W, { sy: 0.3, seg: 10 }); B.z(0.42, 0.42, 0.12, 0, 0.2, 0, F.creme, { seg: 10 }); B.k(0.5, 0, 0.42, 0, W, { sy: 0.3, seg: 10 });
} });
typ('lebkuchenhaus', { form: 'box', laut: 'weich', bau: function (B) {
  B.q(10, 7, 9, 0, 0, 0, 0xb5651d, { fenster: [3.5, 3] }); B.d(11, 5, 10.4, 0, 7, 0, F.schoko);
  B.q(11.2, 0.4, 0.4, 0, 6.9, 4.7, F.weiss); B.q(11.2, 0.4, 0.4, 0, 6.9, -4.7, F.weiss); B.q(2.2, 4.2, 0.2, 0, 0, 4.55, F.rosa);
  for (var i = 0; i < 7; i++) B.k(0.4, -4.5 + i * 1.5, 6.6, 4.8, BUNT[i % BUNT.length], { seg: 6 });
  B.z(0.4, 0.4, 2.2, 3, 9, 1, F.weiss, { seg: 8 }); B.t(0.4, 0.12, 3, 11.2, 1, F.rot, { rx: PI / 2, segR: 8, segT: 3 });
} });
typ('lollibaum', { form: 'zyl', rau: 0.18, farben: BUNT, laut: 'weich', bau: function (B) {
  B.z(0.3, 0.3, 7.5, 0, 0, 0, F.weiss, { seg: 6 }); B.z(3, 3, 0.9, 0, 10 - 0.45, 0, W, { seg: 16, rx: PI / 2 });
  B.t(2.1, 0.35, 0, 10.0, 0.5, F.weiss, { segR: 16, segT: 3 }); B.t(1.0, 0.35, 0, 10.0, 0.5, F.weiss, { segR: 12, segT: 3 });
} });
typ('zuckerwatte', { form: 'zyl', farben: [0xf8bbd0, 0xb3e5fc, 0xe1bee7], laut: 'weich', bau: function (B) {
  B.z(0.15, 0.2, 3.8, 0, 0, 0, F.weiss, { seg: 6 }); B.i(2.1, 0, 5.4, 0, W, { detail: 1 }); B.i(1.4, 1.3, 4.8, 0.4, W, { detail: 1 }); B.i(1.3, -1.2, 5.0, -0.5, W, { detail: 1 });
} });
typ('eisturm', { form: 'zyl', rau: 0.38, farben: BUNT, laut: 'weich', bau: function (B) {
  B.z(2.2, 0.6, 5, 0, 0, 0, F.waffel, { seg: 10 });
  var c = [0xf8bbd0, 0xfff9c4, 0xc8e6c9, 0x8d5a2b, 0xb3e5fc];
  for (var i = 0; i < 5; i++) B.k(2.2 - i * 0.18, 0, 6.3 + i * 2.6, 0, c[i], { seg: 10, sy: 0.85 });
  B.k(0.5, 0, 18.6, 0, F.rot, { seg: 6 });
} });
typ('schokobrunnen', { form: 'zyl', rau: 0.38, laut: 'weich', bau: function (B) {
  B.z(3, 3.2, 1, 0, 0, 0, F.metall, { seg: 14 }); B.z(2.8, 2.8, 0.1, 0, 0.95, 0, F.schoko, { seg: 14 });
  B.z(0.4, 0.5, 4, 0, 1, 0, F.metall, { seg: 8 }); B.z(1.6, 0.8, 0.5, 0, 3.2, 0, F.schoko, { seg: 12 }); B.z(0.9, 0.5, 0.5, 0, 4.6, 0, F.schoko, { seg: 10 });
} });
typ('riesentorte', { form: 'zyl', rau: 0.38, laut: 'riesig', wert: 3, boss: 'el pastel gigante', bau: function (B) {
  B.z(9, 9, 5, 0, 0, 0, 0xf8bbd0, { seg: 20 }); B.z(9.1, 9.1, 0.6, 0, 4.6, 0, F.weiss, { seg: 20 });
  B.z(6.8, 6.8, 4.5, 0, 5.2, 0, 0xfff3e0, { seg: 18 }); B.z(6.9, 6.9, 0.6, 0, 9.3, 0, 0xec407a, { seg: 18 });
  B.z(4.6, 4.6, 4, 0, 9.9, 0, 0xb3e5fc, { seg: 16 }); B.z(4.7, 4.7, 0.5, 0, 13.6, 0, F.weiss, { seg: 16 });
  for (var i = 0; i < 6; i++) { var a = i * PI / 3; B.z(0.25, 0.25, 2.4, Math.cos(a) * 3, 14.1, Math.sin(a) * 3, BUNT[i], { seg: 6 }); B.k(0.35, Math.cos(a) * 3, 16.8, Math.sin(a) * 3, F.gelb, { seg: 5, leucht: 1 }); }
  for (i = 0; i < 12; i++) { var b = i * PI / 6; B.k(0.7, Math.cos(b) * 8.6, 5.6, Math.sin(b) * 8.6, F.rot, { seg: 6 }); }
} });

/* ===== Extras zum Einsammeln (drehen sich, Größe passt sich dem Loch an) ===== */
typ('x_stern', { form: 'box', laut: 'glas', extra: 'stern', bau: function (B) {
  B.e(stern(5, 0.5, 0.22), 0.2, 0, 0.55, 0, F.gold, { fase: 0.06, rau: 0.15, met: 0.7, leucht: 1 });
} });
typ('x_uhr', { form: 'box', laut: 'metall', extra: 'uhr', bau: function (B) {
  B.z(0.42, 0.42, 0.26, 0, 0.62 - 0.13, 0, F.rot, { rx: PI / 2, rau: 0.25, met: 0.3 });
  B.z(0.35, 0.35, 0.27, 0, 0.62 - 0.135, 0, F.weiss, { rx: PI / 2, rau: 0.3 });
  B.q(0.04, 0.24, 0.02, 0, 0.62, 0.14, F.schwarz, { rund: 0 }); B.q(0.18, 0.04, 0.02, 0.07, 0.62, 0.14, F.schwarz, { rund: 0 });
  B.k(0.15, -0.26, 1.02, 0, F.gold, { thL: PI / 2, met: 0.7, rau: 0.2 }); B.k(0.15, 0.26, 1.02, 0, F.gold, { thL: PI / 2, met: 0.7, rau: 0.2 });
  B.z(0.04, 0.05, 0.22, -0.28, 0, 0, F.dunkelgrau, { rz: 0.4 }); B.z(0.04, 0.05, 0.22, 0.28, 0, 0, F.dunkelgrau, { rz: -0.4 });
} });
typ('x_magnet', { form: 'box', laut: 'metall', extra: 'magnet', bau: function (B) {
  B.t(0.32, 0.13, 0, 0.72, 0, F.rot, { bogen: PI, rau: 0.25, met: 0.3 });
  B.z(0.13, 0.13, 0.32, -0.32, 0.4, 0, F.rot, { rau: 0.25, met: 0.3 }); B.z(0.13, 0.13, 0.32, 0.32, 0.4, 0, F.rot, { rau: 0.25, met: 0.3 });
  B.z(0.135, 0.135, 0.2, -0.32, 0.2, 0, F.metall); B.z(0.135, 0.135, 0.2, 0.32, 0.2, 0, F.metall);
} });
typ('x_blitz', { form: 'box', laut: 'glas', extra: 'blitz', bau: function (B) {
  var s = new T.Shape(); s.moveTo(0.12, 0.62); s.lineTo(-0.3, -0.02); s.lineTo(-0.02, -0.02); s.lineTo(-0.16, -0.62); s.lineTo(0.32, 0.1); s.lineTo(0.04, 0.1); s.lineTo(0.22, 0.62); s.lineTo(0.12, 0.62);
  B.e(s, 0.18, 0, 0.66, 0, 0xffd600, { fase: 0.04, rau: 0.2, leucht: 1 });
} });
typ('x_geschenk', { form: 'box', laut: 'weich', extra: 'geschenk', bau: function (B) {
  B.q(0.7, 0.5, 0.7, 0, 0.1, 0, 0xe53935, { rau: 0.45 });
  B.q(0.78, 0.15, 0.78, 0, 0.6, 0, 0xff5252, { rau: 0.45 });
  B.q(0.15, 0.51, 0.72, 0, 0.095, 0, F.gold, { met: 0.6, rau: 0.25 }); B.q(0.72, 0.51, 0.15, 0, 0.095, 0, F.gold, { met: 0.6, rau: 0.25 });
  B.q(0.15, 0.16, 0.8, 0, 0.595, 0, F.gold, { met: 0.6, rau: 0.25 }); B.q(0.8, 0.16, 0.15, 0, 0.595, 0, F.gold, { met: 0.6, rau: 0.25 });
  B.t(0.13, 0.045, -0.13, 0.86, 0, F.gold, { segR: 10, segT: 4, met: 0.6, rau: 0.25, leucht: 0.6 }); B.t(0.13, 0.045, 0.13, 0.86, 0, F.gold, { segR: 10, segT: 4, met: 0.6, rau: 0.25, leucht: 0.6 });
  B.k(0.075, 0, 0.8, 0, F.gold, { seg: 8, met: 0.6, rau: 0.25, leucht: 0.6 });
} });

})();
/* 🕳️ Loch Nimmersatt – Teil 2: Dinge für Kleinstadt und Großstadt */
(function () {
'use strict';
var L = window.LochTeile;
var T = window.THREE, PI = Math.PI;
var F = L.FARBE, W = F.W, K = L.TYPEN;
function typ(key, def) { def.key = key; K[key] = def; }
function raeder(B, xs, zb, r, b) { xs.forEach(function (x) { B.z(r, r, b, x, 0, zb, F.schwarz, { rx: PI / 2, seg: 10 }); B.z(r, r, b, x, 0, -zb, F.schwarz, { rx: PI / 2, seg: 10 }); B.z(r * 0.55, r * 0.55, b + 0.02, x, r * 0.45, zb, F.hellgrau, { rx: PI / 2, seg: 8 }); B.z(r * 0.55, r * 0.55, b + 0.02, x, r * 0.45, -zb, F.hellgrau, { rx: PI / 2, seg: 8 }); }); }
// Rad-Hilfe: z() setzt Boden bei y → für liegende Räder Mitte = y + h/2; wir wollen Mitte = r → y = r - b/2
function rad(B, x, z, r, b) { B.z(r, r, b, x, r - b / 2, z, F.schwarz, { rx: PI / 2, seg: 10 }); }
function raeder4(B, xv, xh, zb, r, b) { rad(B, xv, zb, r, b); rad(B, xv, -zb, r, b); rad(B, xh, zb, r, b); rad(B, xh, -zb, r, b); }
void raeder;

var AUTO = [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047, 0xffffff, 0x212121, 0x9e9e9e, 0xff7043, 0x8e24aa, 0x00acc1];
var PASTELL = [0xfff3e0, 0xffe0b2, 0xf8bbd0, 0xc8e6c9, 0xbbdefb, 0xfff9c4, 0xd7ccc8, 0xf5f5f5, 0xffccbc, 0xe1bee7];
var GLASBAU = [0x90caf9, 0x80cbc4, 0xb0bec5, 0x9fa8da, 0xa5d6a7, 0xcfd8dc, 0xffcc80];

/* ===== Kleinkram der Straße ===== */
typ('leitkegel', { form: 'zyl', laut: 'weich', bau: function (B) {
  B.q(0.62, 0.06, 0.62, 0, 0, 0, F.orange); B.z(0.05, 0.3, 0.72, 0, 0.06, 0, F.orange, { seg: 8 }); B.z(0.17, 0.21, 0.14, 0, 0.38, 0, F.weiss, { seg: 8 });
} });
typ('hydrant', { form: 'zyl', laut: 'metall', bau: function (B) {
  B.z(0.22, 0.24, 0.1, 0, 0, 0, F.rot, { seg: 8 }); B.z(0.17, 0.19, 0.62, 0, 0.1, 0, F.rot, { seg: 8 }); B.k(0.18, 0, 0.72, 0, F.rot, { seg: 8, thL: PI / 2 });
  B.z(0.07, 0.07, 0.5, 0, 0.42, 0, F.weiss, { rz: PI / 2, seg: 6 });
} });
typ('muelltonne', { form: 'box', farben: [0x43a047, 0x1e88e5, 0x616161, 0xfdd835, 0x8d6e63], laut: 'metall', bau: function (B) {
  B.q(0.62, 1.0, 0.72, 0, 0.05, 0, W); B.q(0.68, 0.08, 0.8, 0, 1.05, 0, W); B.q(0.5, 0.06, 0.06, 0, 0.9, 0.38, F.dunkelgrau);
  rad(B, -0.25, 0.38, 0.1, 0.06); rad(B, 0.25, 0.38, 0.1, 0.06);
} });
typ('briefkasten', { form: 'box', laut: 'metall', bau: function (B) {
  B.z(0.06, 0.06, 0.9, 0, 0, 0, F.dunkelgrau, { seg: 5 }); B.q(0.5, 0.55, 0.38, 0, 0.9, 0, F.gelb); B.q(0.3, 0.04, 0.02, 0, 1.25, 0.2, F.schwarz);
  B.k(0.25, 0, 1.45, 0, F.gelb, { sx: 1, sz: 0.76, thL: PI / 2, seg: 8 });
} });
typ('parkuhr', { form: 'zyl', laut: 'metall', bau: function (B) {
  B.z(0.04, 0.05, 1.2, 0, 0, 0, F.dunkelgrau, { seg: 5 }); B.q(0.26, 0.4, 0.2, 0, 1.2, 0, F.hellgrau); B.q(0.18, 0.12, 0.02, 0, 1.4, 0.11, F.glas);
} });
typ('ampel', { form: 'zyl', laut: 'metall', bau: function (B) {
  B.z(0.08, 0.09, 3.4, 0, 0, 0, F.dunkelgrau, { seg: 6 }); B.q(0.38, 1.0, 0.32, 0, 3.3, 0, F.schwarz);
  B.k(0.11, 0, 4.06, 0.17, F.rot, { seg: 6, leucht: 1 }); B.k(0.11, 0, 3.8, 0.17, F.gelb, { seg: 6 }); B.k(0.11, 0, 3.54, 0.17, 0x43ea53, { seg: 6 });
} });
typ('schild', { form: 'zyl', farben: [0xe53935, 0x1e88e5, 0xfdd835], laut: 'metall', bau: function (B) {
  B.z(0.05, 0.05, 2.4, 0, 0, 0, F.hellgrau, { seg: 5 }); B.z(0.38, 0.38, 0.05, 0, 2.4 - 0.025, 0.05, W, { rx: PI / 2, seg: 12 });
  B.q(0.5, 0.1, 0.06, 0, 2.35, 0.08, F.weiss);
} });
typ('telefonzelle', { form: 'box', farben: [0xfdd835, 0xec407a, 0xe53935], laut: 'glas', bau: function (B) {
  B.q(1.05, 2.3, 1.05, 0, 0, 0, W, { fenster: [2.3, 0.55] }); B.q(1.15, 0.2, 1.15, 0, 2.3, 0, W); B.q(0.9, 0.25, 0.05, 0, 2.05, 0.53, F.weiss);
} });
typ('roller', { form: 'box', rau: 0.26, met: 0.2, farben: AUTO, laut: 'metall', bau: function (B) {
  B.q(1.2, 0.12, 0.3, 0, 0.12, 0, W); B.z(0.13, 0.13, 0.1, -0.55, 0, 0, F.schwarz, { rx: PI / 2, seg: 8 }); B.z(0.13, 0.13, 0.1, 0.55, 0, 0, F.schwarz, { rx: PI / 2, seg: 8 });
  B.z(0.04, 0.04, 1.0, 0.55, 0.12, 0, F.dunkelgrau, { seg: 4 }); B.q(0.06, 0.06, 0.5, 0.55, 1.1, 0, F.schwarz);
} });
typ('blumenkuebel', { form: 'box', farben: [0x5cb85c, 0x4caf50, 0xef5350, 0xffca28], laut: 'stein', bau: function (B) {
  B.q(1.1, 0.7, 1.1, 0, 0, 0, F.beton); B.i(0.55, 0, 0.95, 0, W, { detail: 1, sy: 0.7 });
} });
typ('werbetafel', { form: 'box', farben: [0xff7043, 0x42a5f5, 0x66bb6a, 0xab47bc, 0xffca28], laut: 'metall', bau: function (B) {
  B.z(0.15, 0.18, 3.5, -2, 0, 0, F.dunkelgrau, { seg: 6 }); B.z(0.15, 0.18, 3.5, 2, 0, 0, F.dunkelgrau, { seg: 6 });
  B.q(6, 3, 0.3, 0, 3.5, 0, F.weiss); B.q(5.6, 2.6, 0.32, 0, 3.7, 0, W); B.k(0.7, -1.4, 5.0, 0.2, F.weiss, { seg: 8 }); B.q(2.2, 0.4, 0.34, 1.1, 5.1, 0, F.weiss);
} });

/* ===== Fahrzeuge (entlang x) ===== */
var SCHEIBE = 0x22303d;
/* PKW aus Seitenumriss: weiche Karosserie, Fensterband, schräge Scheiben, Felgen, Lichter */
function pkw(B, art, lack) {
  var kurz = art === 'klein', s = new T.Shape(), fe = new T.Shape();
  var hx = kurz ? 1.68 : 2.15, dach = kurz ? 1.6 : 1.52, breit = kurz ? 1.68 : 1.8, rx = kurz ? 1.08 : 1.36, rr = kurz ? 0.34 : 0.38;
  if (kurz) {
    s.moveTo(-hx, 0.32); s.lineTo(-hx, 1.05); s.quadraticCurveTo(-hx + 0.02, 1.5, -hx + 0.3, dach); s.lineTo(0.25, dach);
    s.quadraticCurveTo(0.45, dach - 0.02, 0.6, 1.4); s.lineTo(1.05, 0.98); s.quadraticCurveTo(1.25, 0.9, 1.5, 0.86);
    s.quadraticCurveTo(hx, 0.82, hx, 0.6); s.lineTo(hx, 0.32); s.lineTo(-hx, 0.32);
    fe.moveTo(-hx + 0.12, 1.02); fe.lineTo(-hx + 0.16, 1.4); fe.quadraticCurveTo(-hx + 0.25, dach - 0.07, -hx + 0.45, dach - 0.07); fe.lineTo(0.22, dach - 0.07); fe.quadraticCurveTo(0.38, dach - 0.1, 0.5, 1.38); fe.lineTo(0.88, 1.0); fe.lineTo(-hx + 0.12, 1.02);
  } else {
    s.moveTo(-hx, 0.32); s.lineTo(-hx, 0.78); s.quadraticCurveTo(-hx, 0.95, -1.95, 0.97); s.lineTo(-1.45, 1.0);
    s.quadraticCurveTo(-1.18, 1.04, -1.02, 1.32); s.quadraticCurveTo(-0.86, dach, -0.5, dach); s.lineTo(0.35, dach);
    s.quadraticCurveTo(0.6, dach - 0.01, 0.76, 1.34); s.lineTo(1.15, 1.0); s.quadraticCurveTo(1.3, 0.92, 1.6, 0.9);
    s.lineTo(1.95, 0.86); s.quadraticCurveTo(hx, 0.83, hx, 0.6); s.lineTo(hx, 0.32); s.lineTo(-hx, 0.32);
    fe.moveTo(-1.0, 1.03); fe.lineTo(-0.9, 1.3); fe.quadraticCurveTo(-0.78, dach - 0.08, -0.5, dach - 0.08); fe.lineTo(0.34, dach - 0.08); fe.quadraticCurveTo(0.52, dach - 0.1, 0.63, 1.3); fe.lineTo(0.93, 1.02); fe.lineTo(-1.0, 1.03);
  }
  B.e(s, breit, 0, 0, 0, lack, { fase: 0.1, kurve: 6 });
  B.e(fe, breit + 0.03, 0, 0, 0, SCHEIBE, { rau: 0.06, met: 0.4, kurve: 4 });
  // Front- und Heckscheibe als dünne Glasplatten auf den Schrägen
  var fs = kurz ? [0.6, 1.4, 1.05, 0.98] : [0.76, 1.34, 1.15, 1.0];
  var hs = kurz ? null : [-1.2, 1.03, -0.92, 1.42];
  [fs, hs].forEach(function (l) {
    if (!l) return;
    var dx = l[2] - l[0], dy = l[3] - l[1], len = Math.hypot(dx, dy), a = Math.atan2(dy, dx), nx = -dy / len, ny = dx / len;
    if (ny < 0) { nx = -nx; ny = -ny; }
    var cx = (l[0] + l[2]) / 2 + nx * 0.1, cy = (l[1] + l[3]) / 2 + ny * 0.1;
    B.q(len * 0.92, 0.025, breit * 0.84, cx, cy - 0.0125, 0, SCHEIBE, { rz: a, rau: 0.05, met: 0.45, rund: 0 });
  });
  if (kurz) B.q(0.025, 0.42, breit * 0.8, -hx - 0.1, 1.08, 0, SCHEIBE, { rau: 0.05, met: 0.45, rund: 0 });
  // Stoßstangen, Lichter
  B.q(0.22, 0.24, breit + 0.12, hx + 0.06, 0.3, 0, F.dunkelgrau, { rau: 0.5 }); B.q(0.22, 0.24, breit + 0.12, -hx - 0.06, 0.3, 0, F.dunkelgrau, { rau: 0.5 });
  B.k(0.13, hx + 0.08, 0.7, breit * 0.32, F.lampe, { sx: 0.4, leucht: 1, rau: 0.1 }); B.k(0.13, hx + 0.08, 0.7, -breit * 0.32, F.lampe, { sx: 0.4, leucht: 1, rau: 0.1 });
  B.q(0.06, 0.13, 0.36, -hx - 0.1, kurz ? 0.85 : 0.78, breit * 0.34, F.rot, { rau: 0.2, leucht: 1 }); B.q(0.06, 0.13, 0.36, -hx - 0.1, kurz ? 0.85 : 0.78, -breit * 0.34, F.rot, { rau: 0.2, leucht: 1 });
  // Räder mit Felgen
  [[rx, 1], [-rx, 1], [rx, -1], [-rx, -1]].forEach(function (q) {
    var z = q[1] * (breit / 2 - 0.06);
    B.z(rr, rr, 0.28, q[0], rr - 0.14, z, 0x1d1f21, { rx: PI / 2, rau: 0.85 });
    B.z(rr * 0.58, rr * 0.58, 0.3, q[0], rr - 0.15, z, F.metall, { rx: PI / 2 });
  });
}
typ('auto', { form: 'box', rau: 0.26, met: 0.2, farben: AUTO, laut: 'metall', bau: function (B) { pkw(B, 'gross', W); } });
typ('kleinwagen', { form: 'box', rau: 0.26, met: 0.2, farben: AUTO, laut: 'metall', bau: function (B) { pkw(B, 'klein', W); } });
typ('taxi', { form: 'box', rau: 0.26, met: 0.2, laut: 'metall', bau: function (B) {
  pkw(B, 'gross', F.gelb);
  B.q(0.7, 0.24, 0.36, -0.1, 1.58, 0, F.weiss, { leucht: 1 }); B.q(4.3, 0.06, 0.02, 0, 0.75, 0.905, F.schwarz, { rund: 0 }); B.q(4.3, 0.06, 0.02, 0, 0.75, -0.905, F.schwarz, { rund: 0 });
} });
typ('lieferwagen', { form: 'box', rau: 0.26, met: 0.2, farben: [0xffffff, 0xfdd835, 0x1e88e5, 0xe53935], laut: 'metall', bau: function (B) {
  B.q(5.2, 2.3, 2.1, -0.4, 0.4, 0, W); B.q(1.2, 1.5, 2.0, 2.6, 0.4, 0, W); B.q(0.1, 0.8, 1.8, 3.15, 1.0, 0, F.glas);
  B.q(0.8, 0.7, 0.04, 2.5, 1.1, 1.02, F.glas); B.q(0.8, 0.7, 0.04, 2.5, 1.1, -1.02, F.glas);
  raeder4(B, 2.2, -2.0, 0.9, 0.42, 0.3);
} });
typ('bus', { form: 'box', rau: 0.26, met: 0.2, farben: [0xfdd835, 0xe53935, 0x1e88e5, 0x43a047, 0xffffff], laut: 'metall', bau: function (B) {
  B.q(11, 2.9, 2.5, 0, 0.45, 0, W, { fenster: [2.4, 1.6] }); B.q(11.05, 0.15, 2.52, 0, 3.35, 0, F.weiss); B.q(0.1, 1.4, 2.3, 5.52, 1.6, 0, F.glas);
  B.q(1.8, 0.4, 0.06, 5.0, 3.0, 0, F.schwarz, { leucht: 1 });
  raeder4(B, 3.6, -3.4, 1.12, 0.55, 0.35);
} });
typ('lkw', { form: 'box', rau: 0.26, met: 0.2, farben: [0xe53935, 0x1e88e5, 0xffffff, 0x43a047, 0xff7043], laut: 'metall', bau: function (B) {
  B.q(2.4, 2.8, 2.5, 4.0, 0.5, 0, W); B.q(0.1, 1.0, 2.2, 5.22, 1.9, 0, F.glas); B.q(7.2, 3.4, 2.55, -0.9, 0.7, 0, F.weiss);
  B.q(7.25, 0.5, 2.6, -0.9, 0.7, 0, 0x546e7a);
  rad(B, 4.0, 1.15, 0.55, 0.4); rad(B, 4.0, -1.15, 0.55, 0.4); rad(B, -2.2, 1.15, 0.55, 0.4); rad(B, -2.2, -1.15, 0.55, 0.4); rad(B, -3.4, 1.15, 0.55, 0.4); rad(B, -3.4, -1.15, 0.55, 0.4);
} });
typ('feuerwehr', { form: 'box', rau: 0.26, met: 0.2, laut: 'metall', bau: function (B) {
  B.q(8.5, 2.7, 2.5, 0, 0.5, 0, F.rot, { fenster: [2.7, 1.8] }); B.q(0.1, 1.0, 2.2, 4.27, 1.7, 0, F.glas); B.q(8.6, 0.25, 2.55, 0, 1.2, 0, F.weiss);
  B.q(6.5, 0.25, 0.9, -0.6, 3.3, 0, F.hellgrau); B.q(6.5, 0.12, 0.12, -0.6, 3.55, 0.4, F.hellgrau); B.q(6.5, 0.12, 0.12, -0.6, 3.55, -0.4, F.hellgrau);
  B.q(0.6, 0.25, 1.6, 3.4, 3.2, 0, 0x1e88e5, { leucht: 1 });
  raeder4(B, 2.8, -2.6, 1.15, 0.55, 0.35);
} });

/* ===== Kleine Bauten ===== */
typ('kiosk', { form: 'box', farben: PASTELL, laut: 'holz', bau: function (B) {
  B.q(3, 2.6, 3, 0, 0, 0, W, { fenster: [2.6, 1.4] }); B.q(3.6, 0.3, 3.6, 0, 2.6, 0, F.dunkelgrau);
  for (var i = 0; i < 5; i++) B.q(0.6, 0.08, 1.2, -1.2 + i * 0.6, 2.25, 2.0, i % 2 ? F.weiss : F.rot, { rx: 0.35 });
  B.q(1.6, 0.5, 0.1, 0, 2.95, 1.0, F.gelb);
} });
typ('haltestelle', { form: 'box', laut: 'glas', bau: function (B) {
  B.q(4, 0.15, 1.7, 0, 2.5, 0, F.dunkelgrau); B.q(4, 2.2, 0.08, 0, 0.3, -0.75, F.glas); B.q(0.08, 2.5, 1.6, -1.96, 0, 0, F.glas);
  B.q(0.12, 2.5, 0.12, 1.9, 0, -0.75, F.dunkelgrau); B.q(0.12, 2.5, 0.12, -1.9, 0, -0.75, F.dunkelgrau);
  B.q(2.4, 0.1, 0.5, 0, 0.5, -0.4, F.holz); B.z(0.05, 0.05, 2.8, 2.3, 0, 0.6, F.hellgrau, { seg: 4 }); B.z(0.3, 0.3, 0.05, 2.3, 2.75, 0.6, F.gelb, { rx: PI / 2, seg: 10 });
} });
typ('brunnen', { form: 'zyl', laut: 'stein', bau: function (B) {
  B.z(2.6, 2.8, 0.8, 0, 0, 0, F.stein, { seg: 16 }); B.z(2.35, 2.35, 0.04, 0, 0.72, 0, 0x5aa9e6, { seg: 16 });
  B.z(0.4, 0.55, 2, 0, 0.7, 0, F.stein, { seg: 8 }); B.z(1.1, 0.5, 0.4, 0, 2.6, 0, F.stein, { seg: 12 }); B.z(0.25, 0.25, 0.8, 0, 3.0, 0, 0x90caf9, { seg: 6 });
} });
typ('denkmal', { form: 'box', laut: 'stein', bau: function (B) {
  B.q(3, 0.8, 3, 0, 0, 0, F.stein); B.q(1.4, 7, 1.4, 0, 0.8, 0, F.beton); B.p(1.4, 1.2, 1.4, 0, 7.8, 0, F.gold);
} });

/* ===== Häuser ===== */
function haus(dach) {
  return function (B) {
    B.q(8, 5.6, 7, 0, 0, 0, W, { fenster: [2.8, 2.4] }); B.d(8.8, 3.2, 7.8, 0, 5.6, 0, dach);
    B.q(1.3, 2.3, 0.1, 1.2, 0, 3.52, F.dunkelholz); B.q(0.8, 1.6, 0.8, 2.3, 6.6, 1.2, F.ziegel);
    B.q(8.2, 0.25, 7.2, 0, 0, 0, F.stein);
  };
}
typ('haus_rot', { form: 'box', farben: PASTELL, laut: 'stein', bau: haus(0xc0472f) });
typ('haus_grau', { form: 'box', farben: PASTELL, laut: 'stein', bau: haus(0x4e5862) });
typ('haus_braun', { form: 'box', farben: PASTELL, laut: 'stein', bau: haus(0x7b4a2e) });
typ('reihenhaus', { form: 'box', farben: PASTELL, laut: 'stein', bau: function (B) {
  B.q(16, 9, 8, 0, 0, 0, W, { fenster: [3, 2.4] }); B.d(16.4, 3.2, 8.8, 0, 9, 0, 0x8d3b2a);
  [-5.4, 0, 5.4].forEach(function (x) { B.q(1.2, 2.4, 0.1, x, 0, 4.02, F.dunkelholz); });
} });
typ('laden', { form: 'box', farben: PASTELL, laut: 'glas', bau: function (B) {
  B.q(10, 4.6, 8, 0, 0, 0, W, { fenster: [4.6, 2.5] }); B.q(10.3, 0.5, 8.3, 0, 4.6, 0, F.dunkelgrau);
  for (var i = 0; i < 8; i++) B.q(1.25, 0.1, 1.6, -4.4 + i * 1.25, 3.0, 4.6, i % 2 ? F.weiss : 0x2e7d32, { rx: 0.4 });
  B.q(4, 0.8, 0.15, 0, 3.7, 4.05, F.gelb);
} });
typ('tankstelle', { form: 'box', laut: 'metall', bau: function (B) {
  B.q(12, 0.6, 8, 0, 4.5, 0, F.weiss); B.q(12.1, 0.3, 8.1, 0, 4.6, 0, F.rot);
  [[-4.5, -2.5], [4.5, -2.5], [-4.5, 2.5], [4.5, 2.5]].forEach(function (q) { B.q(0.4, 4.5, 0.4, q[0], 0, q[1], F.hellgrau); });
  [-2.5, 0, 2.5].forEach(function (x) { B.q(0.8, 1.7, 0.55, x, 0, 0, F.weiss); B.q(0.6, 0.5, 0.57, x, 1.0, 0, F.rot); });
  B.q(6, 3.6, 4, 0, 0, -6.2, F.weiss, { fenster: [3.6, 2.2] }); B.q(6.2, 0.4, 4.2, 0, 3.6, -6.2, F.rot);
} });
typ('kirche', { form: 'box', laut: 'stein', wert: 2, bau: function (B) {
  B.q(10, 9, 18, 0, 0, 2, 0xe8e0d0, { fenster: [4.5, 3] }); B.d(19, 5, 10.8, 0, 9, 2, 0x7b4a2e, { ry: PI / 2 });
  B.q(4.6, 20, 4.6, 0, 0, -9, 0xe8e0d0, { fenster: [5, 2.3] }); B.p(4.8, 9, 4.8, 0, 20, -9, 0x4f8a6e);
  B.z(1.0, 1.0, 0.15, 0, 16.5 - 0.075, -6.66, F.weiss, { rx: PI / 2, seg: 12 }); B.q(1.5, 3.4, 0.1, 0, 0, 11.03, F.dunkelholz);
  B.q(0.15, 1.6, 0.15, 0, 29, -9, F.gold); B.q(0.9, 0.15, 0.15, 0, 29.9, -9, F.gold);
} });
typ('schule', { form: 'box', farben: [0xffe0b2, 0xfff9c4, 0xffccbc], laut: 'stein', bau: function (B) {
  B.q(24, 8, 12, 0, 0, 0, W, { fenster: [4, 3] }); B.q(24.4, 0.6, 12.4, 0, 8, 0, F.dunkelgrau);
  B.q(4, 3, 2, 0, 0, 6.6, F.weiss); B.q(4.4, 0.4, 2.4, 0, 3, 6.6, F.rot); B.z(0.08, 0.08, 4, 10, 8.6, 4, F.hellgrau, { seg: 4 }); B.q(1.5, 1.0, 0.05, 10.8, 11.4, 4, F.blau);
} });
typ('feuerwache', { form: 'box', laut: 'stein', bau: function (B) {
  B.q(16, 7, 12, 0, 0, 0, 0xffe0b2, { fenster: [3.5, 2.8] }); B.q(16.3, 0.5, 12.3, 0, 7, 0, F.dunkelgrau);
  [-5, 0, 5].forEach(function (x) { B.q(4, 5, 0.15, x, 0, 6.05, F.rot); });
  B.q(3.5, 14, 3.5, 6.5, 0, -4, 0xffe0b2, { fenster: [3.5, 1.7] }); B.p(3.8, 2.5, 3.8, 6.5, 14, -4, F.rot);
} });
typ('wasserturm', { form: 'zyl', laut: 'metall', bau: function (B) {
  [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]].forEach(function (q) { B.q(0.45, 13, 0.45, q[0], 0, q[1], F.dunkelgrau); });
  B.q(5, 0.3, 0.3, 0, 6, 2.2, F.dunkelgrau); B.q(5, 0.3, 0.3, 0, 6, -2.2, F.dunkelgrau);
  B.z(4.2, 4.2, 5.5, 0, 13, 0, 0x90a4ae, { seg: 14 }); B.z(0, 4.6, 2.4, 0, 18.5, 0, 0x607d8b, { seg: 14 });
} });
typ('rathaus', { form: 'box', laut: 'riesig', wert: 3, boss: 'la alcaldía', bau: function (B) {
  B.q(24, 12, 14, 0, 0, 0, 0xe8d5b0, { fenster: [4, 3] }); B.d(24.8, 5, 14.8, 0, 12, 0, 0x6d3b2a);
  B.q(6, 30, 6, 0, 0, -2, 0xe8d5b0, { fenster: [5, 2.5] }); B.p(6.4, 9, 6.4, 0, 30, -2, 0x3f7a64);
  B.z(1.8, 1.8, 0.2, 0, 24 - 0.1, 1.05, F.weiss, { rx: PI / 2, seg: 16 }); B.q(0.15, 1.3, 0.1, 0, 24, 1.2, F.schwarz); B.q(1.0, 0.15, 0.1, 0.45, 24, 1.2, F.schwarz);
  B.q(6, 5, 2.5, 0, 0, 8.2, 0xd9c49a); B.d(6.4, 2, 3, 0, 5, 8.2, 0x6d3b2a, { ry: PI / 2 });
  [-2, 0, 2].forEach(function (x) { B.z(0.3, 0.3, 5, x, 0, 9.3, F.weiss, { seg: 8 }); });
  B.z(0.08, 0.08, 4, 0, 39, -2, F.dunkelgrau, { seg: 4 }); B.q(2, 1.2, 0.05, 1.0, 41.8, -2, F.rot);
} });

/* ===== Großstadt ===== */
typ('buero', { form: 'box', farben: GLASBAU, laut: 'glas', bau: function (B) {
  B.q(14, 16, 14, 0, 0, 0, W, { fenster: [3.4, 2.8] }); B.q(14.4, 0.6, 14.4, 0, 16, 0, F.dunkelgrau);
  B.q(4, 2, 4, 3, 16.6, 2, F.hellgrau); B.q(1.8, 1.2, 1.8, -3.5, 16.6, -3.5, F.dunkelgrau);
} });
typ('buero_hoch', { form: 'box', farben: GLASBAU, laut: 'glas', bau: function (B) {
  B.q(14, 30, 12, 0, 0, 0, W, { fenster: [3.4, 2.8] }); B.q(14.3, 0.6, 12.3, 0, 30, 0, F.dunkelgrau);
  B.q(10, 4, 8, 0, 30.6, 0, W, { fenster: [3.4, 2.8] }); B.z(0.15, 0.2, 6, 3, 34.6, 2, F.hellgrau, { seg: 4 });
} });
typ('hochhaus', { form: 'box', farben: GLASBAU, laut: 'glas', wert: 2, bau: function (B) {
  B.q(16, 52, 16, 0, 0, 0, W, { fenster: [3.5, 3] }); B.q(16.4, 0.8, 16.4, 0, 52, 0, F.dunkelgrau);
  B.q(11, 6, 11, 0, 52.8, 0, W, { fenster: [3.5, 3] }); B.q(5, 3, 5, 0, 58.8, 0, F.hellgrau); B.z(0.2, 0.3, 10, 0, 61.8, 0, F.hellgrau, { seg: 4 });
  B.k(0.4, 0, 72, 0, F.rot, { seg: 5, leucht: 1 }); B.q(16.2, 3, 16.2, 0, 0, 0, 0x37474f);
} });
typ('wolkenkratzer', { form: 'box', farben: GLASBAU, laut: 'glas', wert: 2, bau: function (B) {
  B.q(24, 60, 24, 0, 0, 0, W, { fenster: [3.6, 3] }); B.q(24.4, 1, 24.4, 0, 60, 0, F.dunkelgrau);
  B.q(18, 40, 18, 0, 61, 0, W, { fenster: [3.6, 3] }); B.q(18.4, 1, 18.4, 0, 101, 0, F.dunkelgrau);
  B.q(11, 22, 11, 0, 102, 0, W, { fenster: [3.6, 3] }); B.p(11.2, 8, 11.2, 0, 124, 0, F.hellgrau);
  B.z(0.3, 0.6, 22, 0, 130, 0, F.hellgrau, { seg: 5 }); B.k(0.6, 0, 152, 0, F.rot, { seg: 5, leucht: 1 }); B.q(24.2, 4, 24.2, 0, 0, 0, 0x263238);
} });
typ('rundturm', { form: 'zyl', farben: GLASBAU, laut: 'glas', wert: 2, bau: function (B) {
  B.z(9, 9, 70, 0, 0, 0, W, { seg: 16, fenster: [3.5, -2.8] }); B.z(9.3, 9.3, 1, 0, 70, 0, F.dunkelgrau, { seg: 16 });
  B.z(6, 8, 6, 0, 71, 0, W, { seg: 16, fenster: [3.5, -2.8] }); B.z(0.3, 0.4, 14, 0, 77, 0, F.hellgrau, { seg: 5 });
} });
typ('parkhaus', { form: 'box', laut: 'stein', bau: function (B) {
  B.q(30, 14, 20, 0, 0, 0, F.beton, { fenster: [3.5, 6] }); B.q(30.4, 0.5, 20.4, 0, 14, 0, F.dunkelgrau);
  B.q(5, 3.5, 5, 12, 14.5, 7, F.beton); B.q(5, 0.9, 0.2, -8, 10.5, 10.1, 0x1e88e5); B.q(1.2, 0.9, 0.22, -8, 10.5, 10.12, F.weiss);
} });
typ('kran', { form: 'box', laut: 'metall', ganz: true, bau: function (B) {
  B.q(5, 1.5, 5, 0, 0, 0, F.beton); B.q(2, 58, 2, 0, 1.5, 0, F.gelb); B.q(2.6, 3, 2.6, 0, 59.5, 0, F.gelb);
  B.q(42, 1.6, 1.6, 15, 62.5, 0, F.gelb); B.q(12, 1.6, 1.6, -10, 62.5, 0, F.gelb); B.q(4, 3, 3, -13, 59.5, 0, F.beton);
  B.q(2.2, 2.2, 2.2, 2, 59.5, 2.3, F.glas); B.z(0.06, 0.06, 18, 28, 44.5, 0, F.dunkelgrau, { seg: 3 }); B.q(1.2, 1.2, 1.2, 28, 43.3, 0, F.rot);
  B.z(0.2, 0.2, 8, 0, 64.1, 0, F.gelb, { seg: 4 });
} });
typ('stadion', { form: 'zyl', laut: 'riesig', wert: 2, bau: function (B) {
  B.l([[26, 0], [26, 9], [24, 9], [15, 1.5], [14, 1.5], [14, 0]], 0, 0, 0, 0xcfd8dc, { seg: 28 });
  B.z(14, 14, 0.4, 0, 0, 0, 0x5aa83c, { seg: 28 }); B.q(10, 0.05, 0.3, 0, 0.42, 0, F.weiss); B.t(3, 0.15, 0, 0.45, 0, F.weiss, { rx: PI / 2, segR: 16, segT: 3 });
  for (var i = 0; i < 4; i++) { var a = i * PI / 2 + PI / 4; B.q(0.6, 18, 0.6, Math.cos(a) * 27, 0, Math.sin(a) * 27, F.hellgrau); B.q(3, 1.5, 0.6, Math.cos(a) * 27, 18, Math.sin(a) * 27, F.lampe, { leucht: 1, ry: -a }); }
} });
typ('fernsehturm', { form: 'zyl', laut: 'riesig', wert: 3, boss: 'la torre de televisión', bau: function (B) {
  B.z(10, 12, 4, 0, 0, 0, F.beton, { seg: 14 }); B.z(2.6, 4.4, 104, 0, 4, 0, F.beton, { seg: 14 });
  B.k(10, 0, 113, 0, 0x9aa7b0, { seg: 16, ringe: 10 }); B.z(10.2, 10.2, 3, 0, 111.5, 0, 0x5d8fb0, { seg: 16, fenster: [3, -2.4] });
  B.z(1.4, 2.4, 14, 0, 122, 0, F.beton, { seg: 10 }); B.z(0.5, 0.9, 40, 0, 136, 0, 0xe53935, { seg: 6 });
  for (var i = 0; i < 4; i++) B.z(0.95, 0.95, 4, 0, 140 + i * 8, 0, F.weiss, { seg: 6 });
  B.k(0.8, 0, 176.5, 0, F.rot, { seg: 5, leucht: 1 });
} });

})();
/* 🕳️ Loch Nimmersatt – Teil 2b: Dinge für die neuen Welten (12.12.2026)
   🚀 Mondbasis · 🧸 Kinderzimmer · 🏗️ Baustelle · 🎄 Weihnachtsmarkt
   Wie alles andere aus einfachen Formen gebaut (eigener, bunter Look). Keine Menschen, keine Tiere. */
(function () {
'use strict';
var L = window.LochTeile;
var T = window.THREE, PI = Math.PI;
var F = L.FARBE, W = F.W, K = L.TYPEN;
function typ(key, def) { def.key = key; K[key] = def; }
function stern(n, ra, ri) {
  var s = new T.Shape();
  for (var i = 0; i <= n * 2; i++) { var a = PI / 2 + i * PI / n, r = i % 2 ? ri : ra; if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r); else s.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  return s;
}
function herz(g) {
  var s = new T.Shape();
  s.moveTo(0, -0.5 * g); s.bezierCurveTo(-0.15 * g, -0.32 * g, -0.55 * g, -0.12 * g, -0.5 * g, 0.18 * g);
  s.bezierCurveTo(-0.45 * g, 0.45 * g, -0.08 * g, 0.48 * g, 0, 0.25 * g);
  s.bezierCurveTo(0.08 * g, 0.48 * g, 0.45 * g, 0.45 * g, 0.5 * g, 0.18 * g);
  s.bezierCurveTo(0.55 * g, -0.12 * g, 0.15 * g, -0.32 * g, 0, -0.5 * g);
  return s;
}
// liegendes Rad (Achse entlang z): Mitte auf Höhe r
function rad(B, x, z, r, b, f) { B.z(r, r, b, x, r - b / 2, z, f || F.schwarz, { rx: PI / 2, seg: 12 }); B.z(r * 0.5, r * 0.5, b + 0.02, x, r - b / 2 - 0.01, z, F.hellgrau, { rx: PI / 2, seg: 8 }); }
// schräger Kristall-Splitter: Fuß bei (bx,0,bz), Neigung a nach +x
function splitter(B, bx, bz, r, h, a, f) {
  var dx = Math.sin(a), dy = Math.cos(a), o = { roh: true, seg: 6, rz: -a, leucht: 1, rau: 0.12, met: 0.1 };
  B.z(r, r, h, bx + dx * h / 2, dy * h / 2 - h / 2, bz, f, o);
  var ht = r * 1.7;
  B.z(0, r, ht, bx + dx * (h + ht / 2), dy * (h + ht / 2) - ht / 2, bz, f, o);
}
var BUNT = [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047, 0xff7043, 0x8e24aa, 0x00acc1, 0xec407a];
var PASTELL = [0xffd6e0, 0xcfe8ff, 0xd8f5d0, 0xfff1b8, 0xe6dcff, 0xffe0c2];

/* =====================================================================
   🚀 MONDBASIS
   ===================================================================== */
typ('mondstein', { form: 'kugel', farben: [0x6e6a66, 0x7d7873, 0x8f877d, 0x5d5955, 0xc9c1b4], laut: 'stein', bau: function (B) {
  B.i(0.5, 0, 0.3, 0, W, { sy: 0.65, beule: 0.25, frei: 1.8, rau: 0.95 }); B.i(0.28, 0.45, 0.17, 0.2, W, { sy: 0.6, beule: 0.25, frei: 2, rau: 0.95 });
} });
typ('kristall', { form: 'zyl', farben: [0x67e8f9, 0xc084fc, 0xf472b6, 0x86efac, 0xfde047], laut: 'glas', bau: function (B) {
  B.i(0.32, 0, 0.04, 0, 0x6b6b7a, { sy: 0.4, beule: 0.2, rau: 0.95 });
  splitter(B, 0, 0, 0.2, 0.75, 0.05, W); splitter(B, 0.17, 0.06, 0.13, 0.45, 0.55, W); splitter(B, -0.16, -0.05, 0.12, 0.42, -0.6, W);
} });
typ('frachtkiste', { form: 'box', farben: [0xf1f5f9, 0xe2e8f0], laut: 'metall', bau: function (B) {
  B.q(1, 0.8, 0.8, 0, 0, 0, W, { rau: 0.45 }); B.q(1.02, 0.14, 0.82, 0, 0.33, 0, 0xf97316); B.q(0.3, 0.3, 0.02, 0.25, 0.42, 0.41, 0x1e40af);
} });
typ('tank', { form: 'zyl', laut: 'metall', bau: function (B) {
  B.z(0.55, 0.55, 1.4, 0, 0.1, 0, 0xe5e7eb, { seg: 14, met: 0.4, rau: 0.3 }); B.k(0.55, 0, 1.5, 0, 0xe5e7eb, { thL: PI / 2, met: 0.4, rau: 0.3 });
  B.z(0.56, 0.56, 0.18, 0, 0.6, 0, 0xef4444); B.z(0.45, 0.5, 0.1, 0, 0, 0, F.dunkelgrau);
} });
typ('satschuessel', { form: 'zyl', laut: 'metall', bau: function (B) {
  B.z(0.5, 0.6, 0.2, 0, 0, 0, F.dunkelgrau); B.z(0.08, 0.1, 1.5, 0, 0.2, 0, F.hellgrau, { seg: 6 });
  B.k(0.95, 0, 1.95, 0.15, F.weiss, { sy: 0.35, th0: PI / 2, thL: PI / 2, rx: 0.55, seg: 14 });
  B.z(0.95, 0.95, 0.04, 0, 1.93, 0.15, 0xdbe4ee, { rx: 0.55, seg: 14 });
  B.z(0.03, 0.03, 0.8, 0, 2.0, 0.35, F.dunkelgrau, { rx: 0.55, seg: 4 }); B.k(0.08, 0, 2.75, 0.75, 0xff5252, { leucht: 1, seg: 6 });
} });
typ('solarpanel', { form: 'box', laut: 'glas', bau: function (B) {
  B.z(0.06, 0.06, 1.0, 0, 0, 0, F.hellgrau, { seg: 6 }); B.q(0.5, 0.08, 0.5, 0, 0, 0, F.dunkelgrau);
  B.q(2.3, 0.06, 1.5, 0, 1.0, 0, F.hellgrau, { rx: -0.5 }); B.q(2.2, 0.08, 1.4, 0, 1.0, 0, 0x1e40af, { rx: -0.5, met: 0.5, rau: 0.15 });
} });
typ('rover', { form: 'box', laut: 'metall', bau: function (B) {
  B.q(2.6, 0.5, 1.5, 0, 0.6, 0, F.weiss, { rau: 0.4 }); B.q(1.1, 0.55, 1.2, -0.55, 1.1, 0, F.hellgrau); B.q(0.06, 0.38, 1.0, 0.07, 1.18, 0, F.glas);
  B.q(1.0, 0.05, 2.7, 0.6, 1.15, 0, 0x1e40af, { met: 0.5, rau: 0.2 });
  [-1, 0, 1].forEach(function (x) { rad(B, x, 0.9, 0.38, 0.3, 0x3f3f46); rad(B, x, -0.9, 0.38, 0.3, 0x3f3f46); });
  B.z(0.03, 0.03, 1.1, -0.95, 1.65, 0.45, F.dunkelgrau, { seg: 4 }); B.k(0.2, -0.95, 2.8, 0.45, F.weiss, { sy: 0.4 });
  B.k(0.09, 1.32, 0.85, 0.45, F.lampe, { leucht: 1, seg: 6 }); B.k(0.09, 1.32, 0.85, -0.45, F.lampe, { leucht: 1, seg: 6 });
} });
typ('rakete', { form: 'zyl', farben: [0xffffff, 0xf1f5f9, 0xfef3c7, 0xe0f2fe], laut: 'metall', bau: function (B) {
  B.z(0.35, 0.45, 0.35, 0, 0, 0, F.dunkelgrau); B.z(0.55, 0.55, 2.6, 0, 0.35, 0, W, { seg: 16, rau: 0.35 });
  B.z(0, 0.55, 1.3, 0, 2.95, 0, F.rot, { seg: 16, rau: 0.35 });
  B.z(0.22, 0.22, 0.1, 0, 2.05, 0.52, F.glas, { rx: PI / 2 }); B.t(0.22, 0.05, 0, 2.1, 0.57, F.hellgrau);
  for (var i = 0; i < 3; i++) { var a = i * PI * 2 / 3 + PI / 2; B.q(0.62, 1.0, 0.1, Math.cos(a) * 0.72, 0.15, Math.sin(a) * 0.72, F.rot, { ry: -a }); }
  B.z(0.56, 0.56, 0.2, 0, 1.5, 0, 0x3b82f6);
} });
typ('ufo', { form: 'zyl', farben: [0xc7ccd6, 0xd9f99d, 0xfbcfe8], laut: 'metall', bau: function (B) {
  [0, 1, 2].forEach(function (i) { var a = i * PI * 2 / 3; B.z(0.05, 0.07, 0.9, Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9, F.hellgrau, { seg: 6 }); B.z(0.18, 0.18, 0.05, Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95, F.hellgrau); });
  B.l([[0, 0], [0.9, 0.05], [1.6, 0.32], [1.65, 0.42], [1.1, 0.7], [0, 0.75]], 0, 0.75, 0, W, { met: 0.6, rau: 0.25 });
  B.k(0.7, 0, 1.45, 0, F.glas, { thL: PI / 2 });
  for (var j = 0; j < 10; j++) { var b = j * PI / 5; B.k(0.1, Math.cos(b) * 1.5, 1.13, Math.sin(b) * 1.5, [0xff4d6d, 0xffd23f, 0x4ade80, 0x60a5fa, 0xc084fc][j % 5], { leucht: 1, seg: 6 }); }
} });
typ('landefaehre', { form: 'box', laut: 'metall', bau: function (B) {
  B.q(1.6, 1.1, 1.6, 0, 1.0, 0, 0xe8b54a, { met: 0.7, rau: 0.3 }); B.q(1.3, 0.9, 1.3, 0, 2.1, 0, F.hellgrau); B.q(0.45, 0.32, 0.05, 0, 2.5, 0.66, F.glas);
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (s) {
    B.r([[s[0] * 0.65, 1.3, s[1] * 0.65], [s[0] * 1.25, 0.12, s[1] * 1.25]], 0.06, F.hellgrau, { seg: 4 }); B.z(0.22, 0.22, 0.06, s[0] * 1.25, 0, s[1] * 1.25, F.hellgrau);
  });
  B.z(0.03, 0.03, 0.8, 0.4, 3.0, 0.4, F.dunkelgrau, { seg: 4 }); B.k(0.07, 0.4, 3.85, 0.4, 0xff5252, { leucht: 1, seg: 6 });
} });
typ('meteorit', { form: 'kugel', laut: 'stein', bau: function (B) {
  B.i(1.6, 0, 1.0, 0, 0x5b5563, { sy: 0.65, beule: 0.3, frei: 1.4, rau: 0.95 });
  [[0.9, 1.3, 0.6], [-0.7, 1.4, 0.8], [0.3, 1.9, -0.5], [-1.0, 0.9, -0.6], [1.2, 0.8, -0.7]].forEach(function (p) { B.k(0.22, p[0], p[1], p[2], 0xff7a1a, { leucht: 1, seg: 6, sy: 0.6 }); });
} });
typ('mondbasis', { form: 'zyl', laut: 'metall', wert: 2, bau: function (B) {
  B.k(3.5, 0, 0, 0, 0xf1f5f9, { thL: PI / 2, seg: 20, rau: 0.4 });
  B.k(3.53, 0, 0, 0, F.glas, { th0: PI * 0.3, thL: PI * 0.06, seg: 20 });
  B.z(1.0, 1.0, 2.4, 0, -0.2, 3.6, F.hellgrau, { rx: PI / 2 }); B.q(0.9, 1.4, 0.1, 0, 0.05, 4.8, F.dunkelgrau);
  B.z(3.6, 3.6, 0.25, 0, 0, 0, F.dunkelgrau, { seg: 20 });
  B.z(0.06, 0.06, 2.4, 1.4, 3.0, 0, F.dunkelgrau, { seg: 4 }); B.k(0.15, 1.4, 5.5, 0, 0xff5252, { leucht: 1, seg: 6 });
  B.k(0.3, 0, 3.55, 0, F.lampe, { leucht: 1 });
} });
typ('sternwarte', { form: 'zyl', laut: 'metall', wert: 2, bau: function (B) {
  B.z(2.4, 2.5, 3, 0, 0, 0, 0xe2e8f0, { seg: 18, fenster: [2.6, 1.6] }); B.k(2.5, 0, 3, 0, 0xcbd5e1, { thL: PI / 2, seg: 18, met: 0.5, rau: 0.3 });
  B.q(0.9, 2.2, 5.2, 0, 3.0, 0, 0x334155, { rx: 0.4 });
  B.z(0.35, 0.45, 3.2, 0, 3.6, 1.6, F.dunkelgrau, { rx: 0.9 });
  B.q(1.2, 1.8, 0.1, 0, 0, 2.48, 0x64748b);
} });
function riesenRakete(B) {
  B.q(13, 2, 13, 0, 0, 0, 0x64748b, { rund: 0.4 });
  B.z(2.6, 3.4, 2.4, 0, 2, 0, F.dunkelgrau, { seg: 16 });
  B.z(3, 3, 30, 0, 4, 0, F.weiss, { seg: 22, rau: 0.35 });
  [10, 22].forEach(function (y) { B.z(3.05, 3.05, 1.6, 0, y, 0, F.rot, { seg: 22 }); });
  B.z(0, 3, 9, 0, 34, 0, F.rot, { seg: 22, rau: 0.35 });
  B.z(1.1, 1.1, 0.3, 0, 26, 2.9, F.glas, { rx: PI / 2 }); B.t(1.1, 0.22, 0, 26.15, 3.05, F.hellgrau);
  for (var i = 0; i < 4; i++) { var a = i * PI / 2 + PI / 4; B.q(3.6, 7, 0.45, Math.cos(a) * 4.4, 4, Math.sin(a) * 4.4, F.rot, { ry: -a }); }
  [-1, 1].forEach(function (s) { B.z(1.2, 1.2, 15, s * 4.3, 3, 0, F.weiss, { seg: 14 }); B.z(0, 1.2, 3, s * 4.3, 18, 0, F.rot, { seg: 14 }); B.z(0.9, 1.2, 1.2, s * 4.3, 2, 0, F.dunkelgrau, { seg: 12 }); });
  B.k(0.5, 0, 43.2, 0, 0xff5252, { leucht: 1, seg: 8 });
}
typ('riesenrakete', { form: 'zyl', laut: 'riesig', wert: 3, boss: 'el cohete gigante', bau: riesenRakete });

/* =====================================================================
   🧸 KINDERZIMMER
   ===================================================================== */
typ('baustein', { form: 'box', farben: [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047, 0xffffff, 0xff7043], laut: 'holz', rau: 0.3, bau: function (B) {
  B.q(0.64, 0.38, 0.32, 0, 0, 0, W, { rund: 0.025 });
  [-0.24, -0.08, 0.08, 0.24].forEach(function (x) { [-0.08, 0.08].forEach(function (z) { B.z(0.065, 0.065, 0.07, x, 0.38, z, W, { seg: 8 }); }); });
} });
typ('bauklotz', { form: 'box', farben: [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047, 0xd2a96a, 0xff7043], laut: 'holz', bau: function (B) {
  B.q(0.46, 0.46, 0.46, 0, 0, 0, W, { rund: 0.04 });
  B.e(stern(5, 0.14, 0.06), 0.02, 0, 0.23, 0.235, F.weiss, { rau: 0.5 });
} });
typ('buntstift', { form: 'box', farben: BUNT, laut: 'holz', bau: function (B) {
  B.z(0.07, 0.07, 1.1, 0, -0.48, 0, W, { rz: PI / 2, roh: true, seg: 6 });
  B.z(0, 0.07, 0.2, 0.65, -0.03, 0, F.hellholz, { rz: -PI / 2, roh: true, seg: 6 });
  B.k(0.025, 0.745, 0.07, 0, W, { seg: 5, ringe: 4 });
  B.z(0.072, 0.072, 0.06, -0.52, 0.04, 0, F.weiss, { rz: PI / 2, roh: true, seg: 6 });
} });
typ('murmel', { form: 'kugel', farben: [0x60a5fa, 0xf472b6, 0x34d399, 0xfbbf24, 0xa78bfa, 0xf87171], laut: 'glas', bau: function (B) {
  B.k(0.17, 0, 0.17, 0, W, { rau: 0.05, met: 0.15, seg: 10 }); B.k(0.09, 0.03, 0.2, 0.05, F.weiss, { sx: 1.6, sy: 0.4, seg: 6 });
} });
typ('wuerfel', { form: 'box', laut: 'holz', bau: function (B) {
  B.q(0.42, 0.42, 0.42, 0, 0, 0, F.weiss, { rund: 0.07, rau: 0.3 });
  [[0, 0], [-0.11, -0.11], [0.11, 0.11], [-0.11, 0.11], [0.11, -0.11]].forEach(function (p) { B.k(0.035, p[0], 0.42, p[1], 0xdc2626, { sy: 0.4, seg: 6 }); });
  [[-0.1, 0.12], [0.1, 0.3]].forEach(function (p) { B.k(0.035, p[0], p[1], 0.21, F.schwarz, { sz: 0.4, seg: 6 }); });
} });
typ('kreisel', { form: 'zyl', farben: BUNT, laut: 'holz', bau: function (B) {
  B.l([[0, 0], [0.05, 0.04], [0.3, 0.24], [0.32, 0.3], [0.2, 0.38], [0, 0.4]], 0, 0, 0, W, { rau: 0.35 });
  B.z(0.321, 0.321, 0.04, 0, 0.27, 0, F.weiss, { seg: 16 }); B.z(0.035, 0.035, 0.22, 0, 0.38, 0, F.hellholz, { seg: 8 });
} });
typ('buch', { form: 'box', farben: BUNT, laut: 'holz', bau: function (B) {
  B.q(0.62, 0.025, 0.85, 0, 0, 0, W, { rund: 0.01 }); B.q(0.58, 0.09, 0.8, 0.02, 0.025, 0, F.creme, { rund: 0.01 });
  B.q(0.62, 0.025, 0.85, 0, 0.11, 0, W, { rund: 0.01 }); B.q(0.035, 0.135, 0.85, -0.3, 0, 0, W, { rund: 0.01 });
  B.q(0.3, 0.004, 0.2, 0.05, 0.135, 0.1, F.weiss, { rund: 0 });
} });
typ('puzzleteil', { form: 'box', farben: BUNT, laut: 'holz', bau: function (B) {
  B.q(0.44, 0.07, 0.44, 0, 0, 0, W, { rund: 0.02 }); B.z(0.09, 0.09, 0.07, 0.27, 0, 0, W, { seg: 10 }); B.z(0.09, 0.09, 0.07, 0, 0, 0.27, W, { seg: 10 });
} });
typ('kissen', { form: 'box', farben: PASTELL, laut: 'weich', bau: function (B) {
  B.q(1.0, 0.3, 0.7, 0, 0, 0, W, { rund: 0.14, rau: 0.9 }); B.k(0.06, 0, 0.3, 0, F.weiss, { sy: 0.4, seg: 6 });
} });
typ('stuhl', { form: 'box', farben: [0xef4444, 0x3b82f6, 0x22c55e, 0xfacc15], laut: 'holz', bau: function (B) {
  B.q(0.6, 0.07, 0.6, 0, 0.5, 0, W); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (s) { B.q(0.06, 0.5, 0.06, s[0] * 0.26, 0, s[1] * 0.26, W); });
  B.q(0.6, 0.48, 0.06, 0, 0.57, -0.27, W); B.q(0.06, 0.07, 0.06, -0.26, 0.57, -0.27, W);
} });
typ('tisch', { form: 'box', laut: 'holz', bau: function (B) {
  B.q(1.9, 0.08, 1.1, 0, 0.66, 0, F.hellholz); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (s) { B.z(0.06, 0.06, 0.66, s[0] * 0.82, 0, s[1] * 0.45, 0xef4444, { seg: 8 }); });
  B.q(0.3, 0.01, 0.4, -0.4, 0.74, 0.1, F.weiss, { rund: 0 }); B.z(0.025, 0.025, 0.5, 0.3, 0.765, 0.2, 0x3b82f6, { rz: PI / 2, roh: true, seg: 6 });
} });
typ('spielkiste', { form: 'box', farben: [0x60a5fa, 0xf472b6, 0x4ade80, 0xfbbf24], laut: 'holz', bau: function (B) {
  B.q(1.6, 0.8, 0.9, 0, 0, 0, W); B.q(1.66, 0.1, 0.96, 0, 0.8, 0, F.weiss); B.k(0.22, 0.45, 0.95, 0.1, F.rot); B.q(0.3, 0.3, 0.3, -0.35, 0.82, 0, F.gelb, { ry: 0.4 });
  B.e(stern(5, 0.25, 0.11), 0.02, 0, 0.4, 0.455, F.gelb);
} });
typ('regal', { form: 'box', laut: 'holz', bau: function (B) {
  B.q(2.0, 2.4, 0.06, 0, 0, -0.22, F.hellholz); B.q(0.08, 2.4, 0.5, -0.96, 0, 0, F.hellholz); B.q(0.08, 2.4, 0.5, 0.96, 0, 0, F.hellholz);
  [0, 0.8, 1.6, 2.34].forEach(function (y) { B.q(2.0, 0.06, 0.5, 0, y, 0, F.hellholz); });
  var x = -0.85, i = 0;
  [0.06, 0.86, 1.66].forEach(function (y, r) { x = -0.85; for (i = 0; i < 9; i++) { var w = 0.1 + ((i * 7 + r * 3) % 4) * 0.03; if (x + w > 0.88) break; B.q(w, 0.48 + ((i + r) % 3) * 0.08, 0.36, x + w / 2, y, 0.02, BUNT[(i + r * 2) % BUNT.length]); x += w + 0.015; } });
} });
typ('bett', { form: 'box', laut: 'holz', bau: function (B) {
  B.q(2.4, 0.4, 1.3, 0, 0.15, 0, F.hellholz); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (s) { B.q(0.1, 0.15, 0.1, s[0] * 1.12, 0, s[1] * 0.58, F.hellholz); });
  B.q(2.3, 0.2, 1.2, 0, 0.55, 0, F.weiss, { rund: 0.06 }); B.q(1.6, 0.12, 1.26, 0.35, 0.68, 0, 0x60a5fa, { rund: 0.06 });
  for (var i = 0; i < 5; i++) B.e(stern(5, 0.1, 0.045), 0.01, -0.2 + i * 0.27, 0.8, ((i % 2) - 0.5) * 0.5, F.gelb, { rx: -PI / 2 });
  B.q(0.5, 0.18, 0.8, -0.85, 0.72, 0, F.weiss, { rund: 0.08 }); B.q(0.1, 1.2, 1.3, -1.2, 0.15, 0, F.hellholz);
} });
typ('schrank', { form: 'box', farben: PASTELL, laut: 'holz', bau: function (B) {
  B.q(2.4, 3.6, 0.8, 0, 0.1, 0, W); B.q(2.5, 0.15, 0.9, 0, 3.7, 0, F.weiss); B.q(2.4, 0.1, 0.8, 0, 0, 0, F.weiss);
  B.q(0.03, 3.2, 0.02, 0, 0.3, 0.41, F.dunkelholz, { rund: 0 }); B.k(0.06, 0.15, 1.9, 0.43, F.gold, { seg: 6 }); B.k(0.06, -0.15, 1.9, 0.43, F.gold, { seg: 6 });
  B.e(herz(0.5), 0.03, -0.6, 2.8, 0.41, 0xf472b6); B.e(stern(5, 0.25, 0.11), 0.03, 0.6, 2.8, 0.41, F.gelb);
} });
typ('stehlampe', { form: 'zyl', farben: PASTELL, laut: 'metall', bau: function (B) {
  B.z(0.3, 0.35, 0.06, 0, 0, 0, F.weiss); B.z(0.035, 0.035, 1.8, 0, 0.06, 0, F.weiss, { seg: 6 });
  B.z(0.28, 0.5, 0.55, 0, 1.75, 0, W, { seg: 14 }); B.k(0.14, 0, 1.78, 0, F.lampe, { leucht: 1, seg: 8 });
} });
typ('globus', { form: 'zyl', laut: 'holz', bau: function (B) {
  B.z(0.25, 0.3, 0.08, 0, 0, 0, F.dunkelholz); B.z(0.04, 0.05, 0.4, 0, 0.08, 0, F.gold, { seg: 6 });
  B.k(0.36, 0, 0.82, 0, 0x3b82f6, { rau: 0.4 });
  [[0.2, 0.95, 0.25, 1.4], [-0.28, 0.75, 0.15, 1.1], [0.05, 0.7, -0.33, 1.3], [-0.1, 1.08, -0.15, 0.9]].forEach(function (p) { B.k(0.13 * p[3], p[0], p[1], p[2], 0x4ade80, { sy: 0.5, seg: 6 }); });
  B.t(0.41, 0.02, 0, 0.82, 0, F.gold, { rz: 0.35, segR: 18 });
} });
typ('trommel', { form: 'zyl', laut: 'holz', bau: function (B) {
  B.z(0.35, 0.35, 0.4, 0, 0, 0, F.rot, { seg: 14 }); B.z(0.37, 0.37, 0.05, 0, 0.38, 0, F.weiss, { seg: 14 }); B.z(0.37, 0.37, 0.05, 0, 0, 0, F.gelb, { seg: 14 });
  B.z(0.025, 0.025, 0.55, 0.15, 0.17, 0.1, F.hellholz, { rz: 1.2, seg: 6 }); B.k(0.04, 0.39, 0.29, 0.1, F.weiss, { seg: 6 });
} });
typ('roboter', { form: 'box', farben: [0x94a3b8, 0x60a5fa, 0xf87171], laut: 'metall', bau: function (B) {
  B.q(0.18, 0.35, 0.18, -0.13, 0, 0, F.dunkelgrau); B.q(0.18, 0.35, 0.18, 0.13, 0, 0, F.dunkelgrau);
  B.q(0.55, 0.5, 0.35, 0, 0.35, 0, W, { met: 0.4, rau: 0.3 }); B.q(0.2, 0.15, 0.02, 0, 0.55, 0.18, 0xfacc15, { leucht: 1 });
  B.q(0.12, 0.42, 0.12, -0.36, 0.42, 0, W, { met: 0.4, rau: 0.3 }); B.q(0.12, 0.42, 0.12, 0.36, 0.42, 0, W, { met: 0.4, rau: 0.3 });
  B.q(0.4, 0.32, 0.32, 0, 0.88, 0, W, { met: 0.4, rau: 0.3 }); B.k(0.05, -0.09, 1.05, 0.16, 0x22d3ee, { leucht: 1, seg: 6 }); B.k(0.05, 0.09, 1.05, 0.16, 0x22d3ee, { leucht: 1, seg: 6 });
  B.z(0.015, 0.015, 0.15, 0, 1.2, 0, F.dunkelgrau, { seg: 4 }); B.k(0.04, 0, 1.37, 0, 0xff5252, { leucht: 1, seg: 6 });
} });
typ('bauturm', { form: 'box', laut: 'holz', bau: function (B) {
  var f = [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047];
  for (var i = 0; i < 4; i++) B.q(0.5, 0.42, 0.5, (i % 2) * 0.04 - 0.02, i * 0.42, 0, f[i], { rund: 0.04, ry: i * 0.12 });
  B.d(0.52, 0.35, 0.5, 0, 1.68, 0, 0xff7043);
} });
typ('sitzsack', { form: 'kugel', farben: [0xff6b9a, 0x4dabf7, 0xffd43b, 0x69db7c, 0xb197fc, 0xff922b], laut: 'weich', bau: function (B) {
  B.i(1.0, 0, 0.55, 0, W, { sy: 0.55, beule: 0.12, rau: 0.85 }); B.i(0.75, -0.45, 0.95, 0, W, { sx: 0.6, sy: 0.9, beule: 0.12, rau: 0.85 });
} });
typ('spielzelt', { form: 'zyl', farben: [0xffd6e0, 0xcfe8ff, 0xfff1b8, 0xd8f5d0], laut: 'weich', bau: function (B) {
  B.z(0, 1.25, 2.7, 0, 0, 0, W, { seg: 8, rau: 0.9 });
  for (var i = 0; i < 4; i++) B.z(0.03, 0.03, 0.7, Math.cos(i * PI / 2) * 0.12, 2.55, Math.sin(i * PI / 2) * 0.12, F.hellholz, { seg: 4, rz: Math.cos(i * PI / 2) * -0.25, rx: Math.sin(i * PI / 2) * 0.25 });
  var tuer = new T.Shape(); tuer.moveTo(-0.45, 0); tuer.lineTo(0.45, 0); tuer.lineTo(0, 1.3); tuer.lineTo(-0.45, 0);
  B.e(tuer, 0.04, 0, 0.01, 1.27, 0x4a3b6b, { rx: -0.43 });
  B.q(0.5, 0.06, 0.5, 0, 0, 1.3, F.rot, { rund: 0.02 });
  [0.7, 1.4].forEach(function (y, j) { B.z(1.25 * (1 - y / 2.7) + 0.01, 1.25 * (1 - (y - 0.15) / 2.7) + 0.01, 0.15, 0, y - 0.15, 0, j ? 0xffa94d : 0x74c0fc, { seg: 8 }); });
} });
typ('puppenhaus', { form: 'box', farben: [0xffe3ec, 0xe7f5ff, 0xfff3bf, 0xebfbee], laut: 'holz', bau: function (B) {
  B.q(2.4, 1.7, 1.3, 0, 0, 0, W, { fenster: [0.55, 0.42] }); B.d(2.6, 0.9, 1.5, 0, 1.7, 0, 0xe8590c);
  B.q(0.45, 0.75, 0.05, 0, 0, 0.66, 0x9c36b5); B.k(0.04, 0.12, 0.38, 0.7, F.gold, { seg: 5 });
  B.q(0.25, 0.5, 0.25, 0.7, 2.0, -0.2, 0xc92a2a); B.e(herz(0.3), 0.04, 0, 2.15, 0.6, 0xff6b9a, { rx: -0.6 });
  B.q(2.5, 0.08, 1.4, 0, 0.85, 0, F.weiss, { rund: 0.02 });
} });
typ('baellebad', { form: 'zyl', laut: 'weich', bau: function (B) {
  B.l([[1.35, 0], [1.6, 0], [1.62, 0.6], [1.5, 0.68], [1.35, 0.6], [1.35, 0.05]], 0, 0, 0, 0x4dabf7, { rau: 0.6 });
  B.z(1.36, 1.36, 0.08, 0, 0, 0, 0x339af0);
  var f = [0xff6b6b, 0xffd43b, 0x69db7c, 0x4dabf7, 0xff922b, 0xda77f2, 0xf783ac];
  for (var i = 0; i < 46; i++) { var a = i * 2.39996, d = Math.sqrt((i + 0.5) / 46) * 1.18, y = 0.3 + (1 - d / 1.18) * 0.28 + (i % 3) * 0.05; B.k(0.19, Math.cos(a) * d, y, Math.sin(a) * d, f[i % f.length], { seg: 7, ringe: 5, rau: 0.35 }); }
} });
function spielburg(B) {
  var stein = 0xf1ede6, dach = [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047];
  B.q(10, 4, 10, 0, 0, 0, stein, { fenster: [2.4, 1.8] });
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (s, i) { B.z(1.7, 1.7, 7, s[0] * 5, 0, s[1] * 5, 0xe7e1d6, { seg: 14 }); B.z(0, 2.1, 3.2, s[0] * 5, 7, s[1] * 5, dach[i], { seg: 14 }); B.k(0.25, s[0] * 5, 10.4, s[1] * 5, F.gold, { seg: 6 }); });
  for (var i = -3; i <= 3; i += 2) { B.q(0.9, 0.8, 0.9, i, 4, 5, stein); B.q(0.9, 0.8, 0.9, i, 4, -5, stein); B.q(0.9, 0.8, 0.9, 5, 4, i, stein); B.q(0.9, 0.8, 0.9, -5, 4, i, stein); }
  B.q(5, 8, 5, 0, 0, 0, 0xfaf7f0, { fenster: [2, 2] }); B.p(5.6, 4, 5.6, 0, 8, 0, 0x8e24aa);
  B.q(2.2, 2.8, 0.3, 0, 0, 5.05, F.dunkelholz); B.k(1.1, 0, 2.8, 5.05, F.dunkelholz, { thL: PI / 2, sz: 0.25, seg: 12 });
  B.z(0.08, 0.08, 3, 0, 12, 0, F.dunkelgrau, { seg: 4 }); B.q(1.5, 0.9, 0.06, 0.75, 14.0, 0, F.gelb); B.e(herz(0.6), 0.08, 0.75, 14.45, 0.05, F.rot);
}
typ('spielburg', { form: 'box', laut: 'riesig', wert: 3, boss: 'el castillo de juguete gigante', bau: spielburg });

/* =====================================================================
   🏗️ BAUSTELLE
   ===================================================================== */
typ('ziegel', { form: 'box', laut: 'stein', bau: function (B) { B.q(0.44, 0.15, 0.22, 0, 0, 0, 0xb5543a, { rund: 0.02, rau: 0.9 }); } });
typ('palette', { form: 'box', laut: 'holz', bau: function (B) {
  [-0.5, 0, 0.5].forEach(function (x) { B.q(0.12, 0.1, 0.8, x, 0, 0, F.hellholz); });
  for (var i = 0; i < 5; i++) B.q(1.2, 0.03, 0.12, 0, 0.1, -0.34 + i * 0.17, F.hellholz, { rund: 0 });
} });
typ('ziegelstapel', { form: 'box', laut: 'stein', bau: function (B) {
  [-0.5, 0, 0.5].forEach(function (x) { B.q(0.12, 0.1, 0.8, x, 0, 0, F.hellholz); }); B.q(1.2, 0.03, 0.8, 0, 0.1, 0, F.hellholz, { rund: 0 });
  for (var r = 0; r < 4; r++) for (var i = 0; i < 2; i++) for (var j = 0; j < 3; j++) B.q(0.5, 0.15, 0.24, -0.27 + i * 0.54, 0.13 + r * 0.16, -0.26 + j * 0.26, r % 2 ? 0xa94a30 : 0xb5543a, { rund: 0.02, rau: 0.9 });
} });
typ('absperrung', { form: 'box', laut: 'metall', bau: function (B) {
  [-0.85, 0.85].forEach(function (x) { B.q(0.06, 0.9, 0.06, x, 0, 0, F.dunkelgrau); B.q(0.12, 0.08, 0.6, x, 0, 0, F.dunkelgrau); });
  for (var i = 0; i < 6; i++) B.q(0.3, 0.26, 0.05, -0.75 + i * 0.3, 0.58, 0, i % 2 ? F.weiss : F.rot, { rund: 0 });
  B.k(0.07, -0.85, 0.98, 0, 0xffb300, { leucht: 1, seg: 6 });
} });
typ('rohr', { form: 'box', farben: [0xb0aea8, 0xf97316, 0x2563eb, 0x16a34a], laut: 'metall', bau: function (B) {
  B.z(0.32, 0.32, 3, 0, 0.32 - 1.5, 0, W, { rz: PI / 2, seg: 14, rau: 0.5 }); B.z(0.24, 0.24, 3.02, 0, 0.32 - 1.51, 0, 0x2b2b2b, { rz: PI / 2, seg: 12 });
} });
typ('kabeltrommel', { form: 'zyl', laut: 'holz', bau: function (B) {
  B.z(0.62, 0.62, 0.08, 0, 0.62 - 0.04, 0.36, F.holz, { rx: PI / 2, seg: 14 }); B.z(0.62, 0.62, 0.08, 0, 0.62 - 0.04, -0.36, F.holz, { rx: PI / 2, seg: 14 });
  B.z(0.48, 0.48, 0.64, 0, 0.62 - 0.32, 0, 0x1f2937, { rx: PI / 2, seg: 14 });
} });
typ('sandhaufen', { form: 'zyl', farben: [0xd9b56c, 0x9e9a94, 0x8d6e4e, 0xc9a26b], laut: 'weich', bau: function (B) {
  B.l([[0, 0], [1.6, 0], [1.35, 0.3], [0.8, 0.85], [0.3, 1.1], [0, 1.15]], 0, 0, 0, W, { weich: true, rau: 0.98 });
} });
typ('werkzeugkiste', { form: 'box', laut: 'metall', bau: function (B) {
  B.q(0.7, 0.32, 0.32, 0, 0, 0, 0xdc2626, { met: 0.3, rau: 0.35 }); B.q(0.72, 0.06, 0.34, 0, 0.32, 0, 0xb91c1c);
  B.q(0.04, 0.12, 0.04, -0.18, 0.38, 0, F.dunkelgrau); B.q(0.04, 0.12, 0.04, 0.18, 0.38, 0, F.dunkelgrau); B.q(0.4, 0.04, 0.05, 0, 0.48, 0, F.dunkelgrau);
} });
typ('helm', { form: 'kugel', farben: [0xfacc15, 0xf97316, 0xffffff], laut: 'weich', bau: function (B) {
  B.k(0.24, 0, 0, 0, W, { thL: PI / 2, sy: 0.85, rau: 0.35 }); B.z(0.3, 0.3, 0.03, 0.05, 0, 0, W, { sx: 1.1 }); B.q(0.04, 0.03, 0.36, 0, 0.19, 0, W);
} });
typ('dixi', { form: 'box', laut: 'weich', bau: function (B) {
  B.q(1.2, 2.3, 1.2, 0, 0, 0, 0x2563eb, { rau: 0.4 }); B.q(1.3, 0.12, 1.3, 0, 2.3, 0, F.weiss); B.q(0.9, 1.9, 0.04, 0, 0.15, 0.61, 0x1d4ed8);
  B.q(0.12, 0.08, 0.04, 0.3, 1.1, 0.64, F.weiss); B.e(stern(5, 0.12, 0.05), 0.03, 0, 1.85, 0.63, F.gelb);
} });
typ('bauwagen', { form: 'box', farben: [0xf97316, 0xfacc15, 0x16a34a, 0x3b82f6], laut: 'holz', bau: function (B) {
  B.q(5, 2.3, 2.4, 0, 0.55, 0, W, { fenster: [1.6, 1.4] }); B.k(2.5, 0, 2.85, 0, F.weiss, { sx: 1.02, sy: 0.12, sz: 0.5, thL: PI / 2, seg: 14 });
  B.q(0.9, 1.7, 0.05, 1.5, 0.55, 1.22, F.dunkelholz); B.q(0.9, 0.12, 0.5, 1.5, 0.2, 1.45, F.dunkelgrau);
  rad(B, -1.4, 1.0, 0.4, 0.25); rad(B, -1.4, -1.0, 0.4, 0.25); rad(B, 1.4, 1.0, 0.4, 0.25); rad(B, 1.4, -1.0, 0.4, 0.25);
} });
typ('container', { form: 'box', farben: [0xf97316, 0xfacc15, 0x2563eb, 0x16a34a, 0xdc2626], laut: 'metall', bau: function (B) {
  B.q(3.4, 1.5, 2.0, 0, 0.1, 0, W, { rau: 0.45, met: 0.3 }); B.q(4.0, 0.25, 2.05, 0, 1.35, 0, W, { rau: 0.45, met: 0.3 });
  for (var i = -1; i <= 1; i++) B.q(0.12, 1.4, 2.08, i * 1.1, 0.1, 0, F.dunkelgrau);
  B.i(0.6, -0.6, 1.6, 0.2, 0x9e9a94, { sy: 0.5, beule: 0.3 }); B.q(0.8, 0.3, 0.3, 0.7, 1.55, -0.2, F.holz, { ry: 0.5 });
} });
typ('betonmischer', { form: 'box', laut: 'metall', bau: function (B) {
  B.q(7.5, 0.5, 2.3, -0.4, 0.7, 0, F.dunkelgrau); B.q(1.9, 2.4, 2.4, 3.0, 0.7, 0, 0xfacc15); B.q(0.05, 1.0, 2.0, 3.97, 1.8, 0, F.glas);
  B.z(1.1, 1.3, 4.2, -1.2, 1.4, 0, 0xf97316, { rz: 1.35, seg: 14 }); B.z(0.5, 1.1, 1.0, 1.3, 2.2, 0, 0xf97316, { rz: 1.35, seg: 12 }); B.z(0.6, 1.25, 1.0, -3.6, 1.25, 0, 0xf97316, { rz: -1.75, seg: 12 });
  [-0.8, -1.6, -2.4].forEach(function (x) { B.t(1.25, 0.08, x, 2.35 + (x + 1.2) * 0.2, 0, F.weiss, { ry: PI / 2, segR: 18 }); });
  rad(B, 3.0, 1.15, 0.55, 0.4); rad(B, 3.0, -1.15, 0.55, 0.4); rad(B, -1.8, 1.15, 0.55, 0.4); rad(B, -1.8, -1.15, 0.55, 0.4); rad(B, -3.0, 1.15, 0.55, 0.4); rad(B, -3.0, -1.15, 0.55, 0.4);
} });
/* Bagger: Arm geht nach vorn und nach UNTEN (Schaufel auf dem Boden) */
function bagger(B, k, boss) {
  var g = 0xfacc15, zb = boss ? 1.55 : 1.1, tief = boss ? 2.9 : 2.3, arm = boss ? 0.72 : 1;   // der Riesen-Bagger ist breiter und kompakter (kippt besser ins Loch)
  B.q(4 * k, 0.8 * k, 0.8 * k, 0, 0, zb * k, 0x27272a, { rund: 0.35 * k }); B.q(4 * k, 0.8 * k, 0.8 * k, 0, 0, -zb * k, 0x27272a, { rund: 0.35 * k });
  B.z(1.3 * k, 1.3 * k, 0.3 * k, 0, 0.8 * k, 0, F.dunkelgrau, { seg: 14 });
  B.q(2.8 * k, 1.3 * k, tief * k, -0.4 * k, 1.1 * k, 0, g); B.q(1.0 * k, 0.6 * k, tief * k, -1.6 * k, 1.1 * k, 0, F.dunkelgrau);
  B.q(1.25 * k, 1.5 * k, 1.1 * k, 0.65 * k, 2.4 * k, 0.55 * k, g); B.q(0.05 * k, 1.0 * k, 0.9 * k, 1.29 * k, 2.75 * k, 0.55 * k, F.glas); B.q(1.0 * k, 0.9 * k, 0.05 * k, 0.65 * k, 2.8 * k, 1.11 * k, F.glas);
  var bl = 3.4 * arm, bx = 0.85 + bl / 2 * Math.cos(0.35), ex = 0.85 + bl * Math.cos(0.35);
  B.q(bl * k, 0.5 * k, 0.45 * k, bx * k, 2.0 * k, -0.35 * k, g, { rz: -0.35 });
  B.q(0.42 * k, 2.2 * k, 0.42 * k, (ex + 0.05) * k, 0.15 * k, -0.35 * k, g, { rz: 0.12 });
  B.q(1.0 * k, 0.7 * k, 1.0 * k, (ex + 0.45) * k, 0, -0.35 * k, F.dunkelgrau, { rund: 0.12 * k });
  if (boss) { B.k(0.25 * k, -1.2 * k, 3.95 * k, 0.5 * k, 0xffb300, { leucht: 1, seg: 8 }); B.z(0.08 * k, 0.08 * k, 1.2 * k, -1.4 * k, 2.4 * k, -0.6 * k, F.dunkelgrau, { seg: 6 }); }
}
typ('bagger', { form: 'box', laut: 'metall', bau: function (B) { bagger(B, 1, false); } });
typ('riesenbagger', { form: 'box', laut: 'riesig', wert: 3, boss: 'la excavadora gigante', bau: function (B) { bagger(B, 3.2, true); } });
typ('radlader', { form: 'box', laut: 'metall', bau: function (B) {
  B.q(3.6, 1.2, 1.9, -0.3, 0.7, 0, 0xfacc15); B.q(1.3, 1.4, 1.5, -0.6, 1.9, 0, 0xfacc15); B.q(0.05, 0.9, 1.3, 0.07, 2.2, 0, F.glas);
  rad(B, 1.0, 1.15, 0.75, 0.55); rad(B, 1.0, -1.15, 0.75, 0.55); rad(B, -1.6, 1.15, 0.75, 0.55); rad(B, -1.6, -1.15, 0.75, 0.55);
  B.q(1.6, 0.2, 0.2, 2.1, 0.7, 0.8, F.dunkelgrau, { rz: -0.25 }); B.q(1.6, 0.2, 0.2, 2.1, 0.7, -0.8, F.dunkelgrau, { rz: -0.25 });
  B.q(0.9, 0.9, 2.5, 3.1, 0, 0, F.dunkelgrau, { rund: 0.12 });
} });
typ('walze', { form: 'box', laut: 'metall', bau: function (B) {
  B.z(0.8, 0.8, 1.9, 1.5, 0.8 - 0.95, 0, F.hellgrau, { rx: PI / 2, seg: 16, met: 0.5, rau: 0.3 });
  B.q(1.2, 0.3, 2.1, 1.5, 1.4, 0, 0xfacc15); B.q(2.6, 1.0, 1.8, -0.6, 0.5, 0, 0xfacc15);
  rad(B, -1.3, 0.95, 0.55, 0.4); rad(B, -1.3, -0.95, 0.55, 0.4);
  B.q(1.1, 0.08, 1.4, -0.8, 2.6, 0, 0xfacc15); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (s) { B.q(0.06, 1.1, 0.06, -0.8 + s[0] * 0.5, 1.5, s[1] * 0.65, F.dunkelgrau); });
} });
typ('rohbau', { form: 'box', laut: 'stein', wert: 2, bau: function (B) {
  for (var s = 0; s < 4; s++) {
    var y = s * 3.6; B.q(12, 0.4, 12, 0, y, 0, F.beton, { rund: 0.05 });
    if (s < 3) { [-5.6, 0, 5.6].forEach(function (x) { [-5.6, 0, 5.6].forEach(function (z) { B.q(0.5, 3.2, 0.5, x, y + 0.4, z, F.beton, { rund: 0.05 }); }); }); if (s < 2) B.q(12, 3.2, 0.3, 0, y + 0.4, -5.8, 0xb5543a, { fenster: [2.5, 2] }); }
  }
  for (var i = 0; i < 5; i++) { B.z(0.05, 0.05, 12, -6 + i * 3, 0, 6.6, F.hellgrau, { seg: 4 }); }
  for (var j = 1; j < 4; j++) { B.q(12, 0.06, 0.06, 0, j * 3.6, 6.6, F.hellgrau, { rund: 0 }); B.q(12, 0.1, 0.8, 0, j * 3.6 - 0.12, 6.9, F.holz, { rund: 0 }); }
  B.q(12.2, 0.15, 0.15, 0, 11.4, 6.6, 0xf97316, { rund: 0 });
} });

/* =====================================================================
   🎄 WEIHNACHTSMARKT
   ===================================================================== */
typ('plaetzchen', { form: 'box', farben: [0xd9a35b, 0xe8b96c, 0xc98a45], laut: 'weich', bau: function (B) {
  B.e(stern(5, 0.24, 0.11), 0.07, 0, 0.035, 0, W, { rx: -PI / 2, fase: 0.015, rau: 0.85 }); B.k(0.05, 0, 0.08, 0, F.rot, { sy: 0.5, seg: 6 });
} });
typ('lebkuchenherz', { form: 'box', laut: 'weich', bau: function (B) {
  B.e(herz(0.7), 0.08, 0, 0.04, 0, 0x8d5a2b, { rx: -PI / 2, fase: 0.015, rau: 0.8 }); B.e(herz(0.42), 0.02, 0, 0.085, 0.02, 0xf9a8d4, { rx: -PI / 2 });
} });
typ('christbaumkugel', { form: 'kugel', farben: [0xdc2626, 0xfacc15, 0x2563eb, 0xe5e7eb, 0x16a34a, 0x9333ea], laut: 'glas', bau: function (B) {
  B.k(0.28, 0, 0.28, 0, W, { met: 0.6, rau: 0.15, seg: 12 }); B.z(0.07, 0.07, 0.08, 0, 0.53, 0, F.gold, { met: 0.7 }); B.t(0.045, 0.012, 0, 0.64, 0, F.gold, { segR: 10 });
} });
typ('kerze', { form: 'zyl', farben: [0xfff7e6, 0xdc2626, 0xfde68a], laut: 'weich', bau: function (B) {
  B.z(0.12, 0.12, 0.5, 0, 0, 0, W, { seg: 12, rau: 0.6 }); B.z(0.008, 0.008, 0.06, 0, 0.5, 0, F.schwarz, { seg: 3 });
  B.k(0.05, 0, 0.6, 0, 0xffb300, { sy: 1.8, leucht: 1, seg: 8 });
} });
typ('paeckchen', { form: 'box', farben: [0x2563eb, 0x16a34a, 0x9333ea, 0x0891b2, 0xdb2777], laut: 'weich', bau: function (B) {
  B.q(0.5, 0.36, 0.5, 0, 0, 0, W, { rau: 0.5 }); B.q(0.1, 0.37, 0.52, 0, 0, 0, F.weiss, { rund: 0 }); B.q(0.52, 0.37, 0.1, 0, 0, 0, F.weiss, { rund: 0 });
  B.k(0.07, -0.06, 0.4, 0, F.weiss, { sx: 1.3, sy: 0.6, seg: 6 }); B.k(0.07, 0.06, 0.4, 0, F.weiss, { sx: 1.3, sy: 0.6, seg: 6 });
} });
typ('tasse', { form: 'zyl', farben: [0xdc2626, 0x16a34a, 0x2563eb, 0xffffff], laut: 'glas', bau: function (B) {
  B.z(0.14, 0.12, 0.28, 0, 0, 0, W, { seg: 12, rau: 0.3 }); B.z(0.12, 0.12, 0.02, 0, 0.26, 0, 0x7f1d1d); B.t(0.08, 0.025, 0.16, 0.14, 0, W, { segR: 10 });
} });
typ('schneehaufen', { form: 'kugel', laut: 'weich', bau: function (B) {
  B.i(0.7, 0, 0.25, 0, 0xf8fafc, { sy: 0.5, beule: 0.2, rau: 0.95 }); B.i(0.45, 0.45, 0.2, 0.25, 0xf1f5f9, { sy: 0.55, beule: 0.2, rau: 0.95 });
} });
typ('schlitten', { form: 'box', farben: [0xdc2626, 0x2563eb, 0xb07a45], laut: 'holz', bau: function (B) {
  [-0.35, 0.35].forEach(function (z) { B.r([[-0.85, 0.05, z], [0.55, 0.05, z], [0.85, 0.2, z], [0.85, 0.42, z]], 0.035, W, { seg: 10 }); B.q(0.06, 0.3, 0.06, -0.5, 0.05, z, W); B.q(0.06, 0.3, 0.06, 0.4, 0.05, z, W); });
  for (var i = 0; i < 5; i++) B.q(0.22, 0.06, 0.82, -0.6 + i * 0.25, 0.35, 0, F.hellholz);
} });
typ('schneemann', { form: 'zyl', laut: 'weich', bau: function (B) {
  B.k(0.55, 0, 0.5, 0, 0xf8fafc, { rau: 0.95 }); B.k(0.4, 0, 1.25, 0, 0xf8fafc, { rau: 0.95 }); B.k(0.29, 0, 1.82, 0, 0xf8fafc, { rau: 0.95 });
  B.z(0.22, 0.22, 0.04, 0, 2.03, 0, F.schwarz); B.z(0.16, 0.16, 0.3, 0, 2.05, 0, F.schwarz); B.z(0.165, 0.165, 0.06, 0, 2.1, 0, F.rot);
  B.z(0, 0.05, 0.25, 0, 1.75, 0.38, F.orange, { rx: PI / 2, seg: 8 });
  B.k(0.035, -0.1, 1.92, 0.25, F.schwarz, { seg: 5 }); B.k(0.035, 0.1, 1.92, 0.25, F.schwarz, { seg: 5 });
  [1.38, 1.2, 1.02].forEach(function (y) { B.k(0.04, 0, y, 0.39, F.schwarz, { seg: 5 }); });
  B.t(0.27, 0.07, 0, 1.6, 0, F.rot, { rx: PI / 2, segR: 14 });
  B.r([[0.35, 1.3, 0], [0.75, 1.05, 0.05], [0.95, 0.9, 0.08]], 0.03, 0x6d4c2f, { seg: 5 }); B.r([[-0.35, 1.3, 0], [-0.75, 1.05, 0.05], [-0.95, 0.9, 0.08]], 0.03, 0x6d4c2f, { seg: 5 });
} });
function tannenStufen(B, k, kugeln) {
  B.z(0.25 * k, 0.32 * k, 1.0 * k, 0, 0, 0, F.braun, { seg: 8 });
  var st = [[1.6, 2.2, 0.8], [1.25, 1.9, 1.9], [0.9, 1.6, 2.9], [0.55, 1.2, 3.8]];
  st.forEach(function (s) { B.z(0, s[0] * k, s[1] * k, 0, s[2] * k, 0, 0x1f7a3a, { seg: 10 }); });
  var f = [0xdc2626, 0xfacc15, 0x2563eb, 0xe5e7eb, 0x9333ea, 0xf97316];
  for (var i = 0; i < kugeln; i++) {
    var s2 = st[i % 3], a = i * 2.4, hf = 0.25 + (i % 2) * 0.2, rr = s2[0] * (1 - hf) * 0.98;
    B.k(0.12 * k, Math.cos(a) * rr * k, (s2[2] + s2[1] * hf) * k, Math.sin(a) * rr * k, f[i % f.length], { met: 0.5, rau: 0.2, seg: 8, leucht: i % 3 === 0 ? 1 : 0 });
  }
  B.e(stern(5, 0.38, 0.16), 0.1, 0, 5.15 * k, 0, F.gold, { sx: k, sy: k, sz: k, leucht: 1, met: 0.6, rau: 0.2 });
}
typ('christbaum', { form: 'zyl', laut: 'holz', bau: function (B) { tannenStufen(B, 0.6, 12); } });
typ('marktstand', { form: 'box', farben: [0xdc2626, 0x16a34a, 0x2563eb, 0xb45309], laut: 'holz', bau: function (B) {
  B.q(3.0, 1.1, 1.6, 0, 0, 0, F.holz, { rau: 0.85 }); B.q(3.1, 0.1, 1.7, 0, 1.1, 0, F.dunkelholz);
  B.q(3.0, 2.2, 0.1, 0, 1.2, -0.75, F.holz, { rau: 0.85 }); B.q(0.12, 2.2, 0.12, -1.45, 1.2, 0.75, F.dunkelholz); B.q(0.12, 2.2, 0.12, 1.45, 1.2, 0.75, F.dunkelholz);
  B.d(3.4, 1.0, 2.3, 0, 3.4, 0, W);
  for (var i = 0; i < 9; i++) B.k(0.07, -1.5 + i * 0.375, 3.32, 1.08, [0xffd23f, 0xff4d6d, 0x4ade80][i % 3], { leucht: 1, seg: 6, ringe: 4, roh: true });
  [[-0.9, 0xfacc15], [-0.3, 0xdc2626], [0.3, 0x8d5a2b], [0.9, 0xf9a8d4]].forEach(function (p) { B.q(0.4, 0.25, 0.4, p[0], 1.2, 0.3, p[1], { rund: 0.05 }); });
  B.e(stern(5, 0.3, 0.13), 0.06, 0, 3.0, 1.15, F.gold, { leucht: 1 });
} });
typ('karussell', { form: 'zyl', laut: 'metall', wert: 2, bau: function (B) {
  B.z(3.2, 3.3, 0.4, 0, 0, 0, F.holz, { seg: 20 }); B.z(0.35, 0.35, 3.4, 0, 0.4, 0, F.gold, { seg: 10, met: 0.6, rau: 0.3 });
  for (var i = 0; i < 8; i++) {
    var a = i * PI / 4; B.z(0.05, 0.05, 3.0, Math.cos(a) * 2.6, 0.4, Math.sin(a) * 2.6, F.gold, { seg: 6 });
    if (i % 2) B.q(0.9, 0.6, 0.6, Math.cos(a) * 2.6, 0.5, Math.sin(a) * 2.6, [0xdc2626, 0x2563eb, 0x16a34a, 0xfacc15][(i - 1) / 2], { ry: -a, rund: 0.2 });
    else B.k(0.45, Math.cos(a) * 2.6, 1.0, Math.sin(a) * 2.6, [0xf472b6, 0x60a5fa, 0xfbbf24, 0x4ade80][i / 2], { sy: 0.7, thL: PI / 2 });
  }
  for (var j = 0; j < 16; j++) B.k(3.4, 0, 3.65, 0, j % 2 ? F.weiss : F.rot, { sy: 0.5, thL: PI / 2, phi0: j * PI / 8, phiL: PI / 8 });
  B.z(3.45, 3.45, 0.35, 0, 3.3, 0, F.gold, { seg: 20 });
  for (var k = 0; k < 12; k++) { var b = k * PI / 6; B.k(0.1, Math.cos(b) * 3.45, 3.45, Math.sin(b) * 3.45, F.lampe, { leucht: 1, seg: 6, ringe: 4, roh: true }); }
  B.k(0.35, 0, 5.15, 0, F.gold, { seg: 8 });
} });
typ('pyramide', { form: 'zyl', laut: 'holz', wert: 2, bau: function (B) {
  B.z(0.12, 0.12, 4.6, 0, 0, 0, F.dunkelholz, { seg: 8 });
  [[1.7, 0.3], [1.3, 1.6], [0.9, 2.8]].forEach(function (s, i) {
    B.z(s[0], s[0], 0.12, 0, s[1], 0, F.hellholz, { seg: 6, roh: true });
    for (var c = 0; c < 6; c++) {
      var a = c * PI / 3; B.q(0.08, 1.2, 0.08, Math.cos(a) * s[0] * 0.92, s[1], Math.sin(a) * s[0] * 0.92, F.hellholz);
      if (i === 0) { B.z(0.06, 0.06, 0.3, Math.cos(a) * 1.55, 0.42, Math.sin(a) * 1.55, F.weiss, { seg: 6 }); B.k(0.04, Math.cos(a) * 1.55, 0.78, Math.sin(a) * 1.55, 0xffb300, { sy: 1.8, leucht: 1, seg: 5 }); }
    }
    B.k(0.2, Math.cos(i * 2) * s[0] * 0.5, s[1] + 0.3, Math.sin(i * 2) * s[0] * 0.5, [0xdc2626, 0x16a34a, 0x2563eb][i], { sy: 1.4, seg: 6 });
  });
  for (var f = 0; f < 6; f++) { var b = f * PI / 3; B.q(1.0, 0.03, 0.3, Math.cos(b) * 0.55, 4.55, Math.sin(b) * 0.55, F.hellholz, { ry: -b, rx: 0.4 }); }
  B.k(0.12, 0, 4.65, 0, F.gold, { seg: 6 });
} });
typ('weihnachtsstern', { form: 'zyl', laut: 'metall', bau: function (B) {
  B.z(0.08, 0.1, 3.4, 0, 0, 0, F.dunkelgrau, { seg: 6 }); B.e(stern(5, 0.9, 0.38), 0.2, 0, 3.9, 0, F.gold, { leucht: 1, met: 0.5, rau: 0.25, fase: 0.04 });
} });
typ('riesenbaum', { form: 'zyl', laut: 'riesig', wert: 3, boss: 'el árbol de Navidad gigante', bau: function (B) {
  tannenStufen(B, 7, 36);
  [[1.6, 2.2, 0.8], [1.25, 1.9, 1.9], [0.9, 1.6, 2.9]].forEach(function (s) { B.t(s[0] * 7 * 0.7 + 0.1, 0.16, 0, (s[2] + s[1] * 0.3) * 7, 0, F.gold, { rx: PI / 2, segR: 30, segT: 4, met: 0.6, rau: 0.25 }); });
  for (var i = 0; i < 6; i++) { var a = i * PI / 3 + 0.3; B.q(1.6, 1.2, 1.6, Math.cos(a) * 9, 0, Math.sin(a) * 9, [0xdc2626, 0x2563eb, 0x16a34a, 0x9333ea, 0xfacc15, 0x0891b2][i], { ry: a }); }
} });

/* =====================================================================
   💎 SCHATZKAMMER (Bonus-Level) – „taler“ = so viele Taler bringt das Ding im Schatz-Level
   ===================================================================== */
function gld(o) { var r = { met: 0.85, rau: 0.22 }; if (o) for (var k in o) r[k] = o[k]; return r; }
var GOLD = 0xffc928, GOLD2 = 0xf2b01e, STEINE = [0xe11d48, 0x10b981, 0x2563eb, 0xa855f7, 0xf59e0b, 0x06b6d4];
function stein(B, r, x, y, z, f) {   // geschliffener Edelstein: Spitze unten, flache Krone oben
  B.z(r, r * 0.03, r * 0.9, x, y, z, f, { seg: 8, roh: true, leucht: 1, met: 0.25, rau: 0.06 });
  B.z(r * 0.68, r, r * 0.42, x, y + r * 0.9, z, f, { seg: 8, roh: true, leucht: 1, met: 0.25, rau: 0.06 });
}
typ('muenze', { form: 'zyl', laut: 'metall', taler: 0.25, bau: function (B) {
  // flach liegend spiegelt sie sonst nur den dunklen Höhlenhimmel → weniger Metall, dafür sattes Gelb
  B.z(0.32, 0.32, 0.08, 0, 0, 0, 0xffcf33, { seg: 16, met: 0.3, rau: 0.35 });
  B.t(0.29, 0.025, 0, 0.08, 0, 0xffe27a, { rx: PI / 2, met: 0.3, rau: 0.3 });
  B.e(stern(5, 0.15, 0.06), 0.03, 0, 0.09, 0, 0xfff0a0, { rx: -PI / 2, met: 0.3, rau: 0.3 });
} });
typ('muenzstapel', { form: 'zyl', laut: 'metall', taler: 1, bau: function (B) {
  for (var i = 0; i < 7; i++) B.z(0.3, 0.3, 0.075, Math.sin(i * 2.1) * 0.03, i * 0.075, Math.cos(i * 1.7) * 0.03, i % 2 ? GOLD : GOLD2, gld({ seg: 14 }));
  B.z(0.3, 0.3, 0.075, 0.45, 0, 0.12, GOLD, gld({ seg: 14 })); B.z(0.3, 0.3, 0.075, 0.28, 0.04, -0.4, GOLD2, gld({ seg: 14, rx: 0.25 }));
} });
typ('edelstein', { form: 'kugel', farben: STEINE, laut: 'glas', taler: 0.5, bau: function (B) { stein(B, 0.32, 0, 0, 0, W); } });
typ('goldbarren', { form: 'box', laut: 'metall', taler: 1, bau: function (B) {
  B.q(0.9, 0.2, 0.42, 0, 0, 0, GOLD, gld({ rund: 0.04 })); B.q(0.72, 0.1, 0.3, 0, 0.2, 0, GOLD2, gld({ rund: 0.03 }));
} });
typ('barrenstapel', { form: 'box', laut: 'metall', taler: 4, bau: function (B) {
  for (var r = 0; r < 3; r++) for (var i = 0; i < 3 - r; i++) {
    var z = (i - (2 - r) / 2) * 0.46;
    B.q(0.9, 0.2, 0.42, 0, r * 0.29, z, GOLD, gld({ rund: 0.04 })); B.q(0.72, 0.09, 0.3, 0, r * 0.29 + 0.2, z, GOLD2, gld({ rund: 0.03 }));
  }
} });
typ('pokal', { form: 'zyl', laut: 'metall', taler: 2, bau: function (B) {
  B.l([[0, 0], [0.33, 0], [0.32, 0.07], [0.1, 0.16], [0.07, 0.48], [0.13, 0.56], [0.33, 0.7], [0.4, 1.0], [0.36, 1.03], [0.3, 0.8], [0, 0.72]], 0, 0, 0, GOLD, gld({ seg: 18 }));
  B.t(0.37, 0.03, 0, 0.86, 0, GOLD2, gld({ rx: PI / 2 }));
  B.k(0.07, 0, 0.84, 0.39, 0xe11d48, { leucht: 1, seg: 8 }); B.k(0.07, 0, 0.84, -0.39, 0x2563eb, { leucht: 1, seg: 8 });
} });
typ('krone', { form: 'zyl', laut: 'metall', taler: 3, bau: function (B) {
  B.k(0.4, 0, 0.12, 0, 0x9f1d2b, { thL: PI / 2, rau: 0.9 });      // rotes Samtkissen innen
  B.z(0.46, 0.44, 0.3, 0, 0, 0, GOLD, gld({ seg: 22, offen: true }));
  B.z(0.43, 0.41, 0.3, 0, 0.002, 0, GOLD2, gld({ seg: 22, offen: true }));
  B.t(0.45, 0.04, 0, 0.02, 0, GOLD2, gld({ rx: PI / 2 })); B.t(0.46, 0.035, 0, 0.3, 0, GOLD2, gld({ rx: PI / 2 }));
  for (var i = 0; i < 6; i++) {
    var a = i * PI / 3, x = Math.cos(a) * 0.44, z = Math.sin(a) * 0.44;
    B.z(0.01, 0.11, 0.32, x, 0.3, z, GOLD, gld({ seg: 6 })); B.k(0.05, x, 0.64, z, GOLD2, gld({ seg: 8 }));
    B.k(0.055, Math.cos(a + PI / 6) * 0.47, 0.16, Math.sin(a + PI / 6) * 0.47, STEINE[i], { leucht: 1, seg: 8 });
  }
} });
function truhe(B, k, holz, offen) {
  var band = GOLD;
  B.q(1.2 * k, 0.6 * k, 0.75 * k, 0, 0, 0, holz, { rund: 0.05 * k, rau: 0.7 });
  [-0.42, 0.42].forEach(function (x) { B.q(0.11 * k, 0.62 * k, 0.78 * k, x * k, -0.01 * k, 0, band, gld({ rund: 0.02 * k })); });
  B.q(1.22 * k, 0.07 * k, 0.77 * k, 0, 0.02 * k, 0, band, gld({ rund: 0.02 * k }));
  if (!offen) {
    B.z(0.375 * k, 0.375 * k, 1.2 * k, 0, 0, 0, holz, { rz: PI / 2, seg: 18, rau: 0.7 });   // gewölbter Deckel
    [-0.42, 0.42].forEach(function (x) { B.t(0.385 * k, 0.05 * k, x * k, 0.6 * k, 0, band, gld({ ry: PI / 2, bogen: PI })); });
    B.q(0.2 * k, 0.24 * k, 0.07 * k, 0, 0.42 * k, 0.38 * k, band, gld({ rund: 0.02 * k }));
    B.k(0.035 * k, 0, 0.5 * k, 0.42 * k, 0x2b1d0e, { seg: 6 });
  } else {
    // offen: Deckel nach hinten geklappt, oben quillt das Gold heraus
    B.q(1.2 * k, 0.14 * k, 0.78 * k, 0, 0.88 * k, -0.57 * k, holz, { rx: 1.25, rund: 0.05 * k, rau: 0.7 });
    [-0.42, 0.42].forEach(function (x) { B.q(0.11 * k, 0.16 * k, 0.8 * k, x * k, 0.875 * k, -0.575 * k, band, gld({ rx: 1.25, rund: 0.02 * k })); });
    B.i(0.52 * k, 0, 0.6 * k, 0, GOLD, gld({ sx: 1.05, sy: 0.42, sz: 0.62, beule: 0.18, frei: 3 }));
    for (var i = 0; i < 9; i++) { var a = i * 2.4; B.z(0.09 * k, 0.09 * k, 0.025 * k, Math.cos(a) * 0.38 * k, 0.74 * k + (i % 3) * 0.02 * k, Math.sin(a) * 0.2 * k, GOLD2, gld({ seg: 12, rx: 0.3 * (i % 3 - 1), rz: 0.25 * (i % 2) })); }
    for (var j = 0; j < 5; j++) stein(B, 0.08 * k, (j - 2) * 0.2 * k, 0.72 * k, (j % 2 ? 0.12 : -0.1) * k, STEINE[j]);
    B.k(0.1 * k, 0.2 * k, 0.86 * k, 0.02 * k, 0xffffff, { met: 0.1, rau: 0.15, seg: 10 });   // große Perle
  }
}
typ('schatztruhe', { form: 'box', farben: [0x8b5a2b, 0x6d3f1c, 0x9a3412, 0x7c2d12], laut: 'holz', taler: 4, bau: function (B) { truhe(B, 1, W, false); } });
typ('offenetruhe', { form: 'box', laut: 'holz', taler: 6, bau: function (B) { truhe(B, 1, 0x8b5a2b, true); } });
typ('schatzhaufen', { form: 'kugel', laut: 'metall', taler: 6, bau: function (B) {
  B.i(1.1, 0, 0.1, 0, GOLD, gld({ sy: 0.45, beule: 0.22, frei: 3 }));
  for (var i = 0; i < 14; i++) { var a = i * 2.39996, d = 0.25 + (i % 5) * 0.17; B.z(0.16, 0.16, 0.04, Math.cos(a) * d, 0.38 - d * 0.28, Math.sin(a) * d, i % 2 ? GOLD : GOLD2, gld({ seg: 12, rx: Math.sin(a) * 0.5, rz: Math.cos(a) * 0.5 })); }
  stein(B, 0.13, 0.3, 0.42, 0.1, 0xe11d48); stein(B, 0.11, -0.35, 0.35, -0.2, 0x10b981); stein(B, 0.12, 0.05, 0.5, -0.3, 0x2563eb);
} });
typ('vase', { form: 'zyl', farben: [0xc2410c, 0x1e3a8a, 0x065f46, 0x7e22ce], laut: 'glas', taler: 1, bau: function (B) {
  B.l([[0, 0], [0.22, 0], [0.24, 0.05], [0.42, 0.45], [0.38, 0.85], [0.18, 1.12], [0.17, 1.3], [0.24, 1.38], [0.2, 1.4], [0, 1.36]], 0, 0, 0, W, { weich: true, seg: 18, rau: 0.35 });
  B.t(0.41, 0.03, 0, 0.5, 0, GOLD, gld({ rx: PI / 2 })); B.t(0.36, 0.025, 0, 0.88, 0, GOLD, gld({ rx: PI / 2 }));
} });
typ('saeule', { form: 'zyl', laut: 'stein', taler: 2, bau: function (B) {
  B.q(1.0, 0.25, 1.0, 0, 0, 0, 0xd9d2e9, { rund: 0.04 }); B.z(0.38, 0.42, 0.18, 0, 0.25, 0, GOLD, gld({ seg: 16 }));
  B.z(0.33, 0.36, 2.6, 0, 0.43, 0, 0xece6f7, { seg: 16, rau: 0.5 });
  B.z(0.42, 0.36, 0.18, 0, 3.03, 0, GOLD, gld({ seg: 16 })); B.q(1.0, 0.22, 1.0, 0, 3.21, 0, 0xd9d2e9, { rund: 0.04 });
} });
typ('thron', { form: 'box', laut: 'holz', taler: 5, bau: function (B) {
  B.q(1.4, 0.55, 1.2, 0, 0, 0, GOLD, gld({ rund: 0.06 })); B.q(1.2, 0.18, 1.0, 0, 0.55, 0.05, 0x9f1d2b, { rund: 0.08, rau: 0.9 });
  B.q(1.4, 1.9, 0.22, 0, 0.55, -0.5, GOLD, gld({ rund: 0.06 })); B.q(1.1, 1.5, 0.08, 0, 0.75, -0.37, 0x9f1d2b, { rund: 0.05, rau: 0.9 });
  [-0.63, 0.63].forEach(function (x) { B.q(0.16, 0.45, 1.1, x, 0.55, 0, GOLD2, gld({ rund: 0.05 })); });
  B.k(0.17, -0.55, 2.55, -0.5, GOLD2, gld({ seg: 10 })); B.k(0.17, 0.55, 2.55, -0.5, GOLD2, gld({ seg: 10 }));
  stein(B, 0.16, 0, 2.2, -0.36, 0xe11d48);
} });
/* Schatzsuche: kleine goldene Truhe, leuchtet, damit man sie von weitem sieht */
typ('x_truhe', { form: 'box', laut: 'metall', extra: 'truhe', bau: function (B) {
  truhe(B, 0.75, 0xd97706, false);
  B.e(stern(5, 0.22, 0.09), 0.06, 0, 1.0, 0, 0xfff3b0, { leucht: 1, met: 0.4, rau: 0.2, fase: 0.02 });
} });
typ('riesentruhe', { form: 'box', laut: 'riesig', wert: 3, boss: 'el cofre del tesoro gigante', taler: 30, bau: function (B) { truhe(B, 6, 0x8b5a2b, true); } });

/* =====================================================================
   🛝 SPIELPLATZ (ohne Kinder – die sind gerade Eis holen)
   ===================================================================== */
function stange(B, a, b, r, f) { B.r([a, b], r, f, { seg: 2, rad: 6 }); }
// Sprosse quer (Achse entlang z), Mitte bei (x, y)
function sprosse(B, x, y, l, f) { B.z(0.035, 0.035, l, x, y - l / 2, 0, f || F.hellholz, { rx: PI / 2, seg: 5 }); }
typ('rutsche', { form: 'box', laut: 'metall', wert: 2, farben: [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047, 0xff7043], bau: function (B) {
  var ph = 1.9;
  [[-1.35, -0.45], [-1.35, 0.45], [-0.45, -0.45], [-0.45, 0.45]].forEach(function (p) { B.z(0.065, 0.065, ph + 1.0, p[0], 0, p[1], F.holz, { seg: 6 }); });
  B.q(1.0, 0.1, 1.0, -0.9, ph, 0, F.hellholz, { rund: 0.02 });
  B.q(1.0, 0.5, 0.06, -0.9, ph + 0.1, -0.47, W, { rund: 0.02 }); B.q(1.0, 0.5, 0.06, -0.9, ph + 0.1, 0.47, W, { rund: 0.02 });
  B.p(1.25, 0.65, 1.25, -0.9, ph + 1.0, 0, F.rot);
  // Leiter hinten
  stange(B, [-2.05, 0, -0.3], [-1.35, ph, -0.3], 0.045, F.holz); stange(B, [-2.05, 0, 0.3], [-1.35, ph, 0.3], 0.045, F.holz);
  for (var i = 1; i < 6; i++) { var t = i / 6; sprosse(B, -2.05 + 0.7 * t, ph * t, 0.6); }
  // Rutschbahn nach +x (schräg), mit Rand und flachem Auslauf
  var x0 = -0.4, x1 = 2.2, y0 = ph + 0.05, y1 = 0.3, L2 = Math.hypot(x1 - x0, y0 - y1), a = Math.atan2(y0 - y1, x1 - x0), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  B.q(L2, 0.06, 0.72, mx, my - 0.03, 0, W, { rz: -a, rund: 0.02, rau: 0.3 });
  B.q(L2, 0.22, 0.06, mx, my + 0.02, -0.36, W, { rz: -a, rund: 0.02, rau: 0.3 }); B.q(L2, 0.22, 0.06, mx, my + 0.02, 0.36, W, { rz: -a, rund: 0.02, rau: 0.3 });
  B.q(0.7, 0.06, 0.72, x1 + 0.3, y1 - 0.05, 0, W, { rund: 0.02, rau: 0.3 });
  B.q(0.1, y1, 0.6, x1 + 0.55, 0, 0, F.metall);
} });
typ('schaukel', { form: 'box', laut: 'metall', wert: 2, farben: [0x1e88e5, 0xe53935, 0x43a047, 0xfdd835], bau: function (B) {
  var hT = 2.45;
  B.z(0.07, 0.07, 3.6, 0, hT - 1.8, 0, W, { rz: PI / 2, seg: 8 });
  [-1.75, 1.75].forEach(function (x) { stange(B, [x, hT, 0], [x * 1.04, 0, -0.95], 0.065, W); stange(B, [x, hT, 0], [x * 1.04, 0, 0.95], 0.065, W); stange(B, [x * 1.02, 0.9, -0.6], [x * 1.02, 0.9, 0.6], 0.04, W); });
  [-0.8, 0.8].forEach(function (x, j) {
    [-0.22, 0.22].forEach(function (d) { B.z(0.014, 0.014, hT - 0.55, x + d, 0.55, 0, F.dunkelgrau, { seg: 4 }); });
    B.q(0.56, 0.06, 0.24, x, 0.5, 0, j ? F.rot : F.gelb, { rund: 0.03 });
  });
} });
typ('wippe', { form: 'box', laut: 'holz', farben: [0xfdd835, 0x43a047, 0xe53935, 0x1e88e5], bau: function (B) {
  B.q(0.34, 0.45, 0.4, 0, 0, 0, F.metall, { rund: 0.05 }); B.z(0.07, 0.07, 0.5, 0, 0.5 - 0.25, 0, F.dunkelgrau, { rx: PI / 2, seg: 8 });
  var a = 0.15, s = Math.sin(a), c = Math.cos(a);
  B.q(3.6, 0.1, 0.34, 0, 0.5, 0, W, { rz: a, rund: 0.04 });
  [1, -1].forEach(function (e) {
    var x = e * 1.5 * c, y = 0.6 + e * 1.5 * s;
    B.q(0.42, 0.08, 0.38, x, y, 0, F.rot, { rz: a, rund: 0.04 });
    var hx = e * 1.15 * c, hy = 0.6 + e * 1.15 * s;
    B.r([[hx, hy, -0.15], [hx, hy + 0.38, -0.13], [hx, hy + 0.38, 0.13], [hx, hy, 0.15]], 0.025, F.dunkelgrau, { seg: 10 });
    B.t(0.18, 0.08, e * 1.62, 0.12, 0, F.schwarz, { rx: PI / 2 });
  });
} });
typ('federwippe', { form: 'box', laut: 'metall', farben: [0xff7043, 0x00acc1, 0xec407a, 0x43a047, 0xfdd835], bau: function (B) {
  B.z(0.32, 0.34, 0.05, 0, 0, 0, F.grau, { seg: 12 });
  for (var y = 0.1; y < 0.5; y += 0.075) B.t(0.13, 0.03, 0, y, 0, F.dunkelgrau, { rx: PI / 2, segR: 10 });
  B.q(0.85, 0.34, 0.42, 0, 0.5, 0, W, { rund: 0.15 });
  B.q(0.32, 0.09, 0.32, -0.12, 0.84, 0, F.schwarz, { rund: 0.04 });
  B.z(0.025, 0.025, 0.28, 0.3, 0.8, 0, F.dunkelgrau, { seg: 5 }); B.z(0.025, 0.025, 0.42, 0.3, 1.08 - 0.21, 0, F.dunkelgrau, { rx: PI / 2, seg: 5 });
  [-0.21, 0.21].forEach(function (z) { B.k(0.045, 0.3, 1.08, z, F.schwarz, { sx: 1.4, seg: 6 }); });
  B.k(0.075, 0.43, 0.7, 0, F.lampe, { leucht: 1, seg: 8 });
  [[-0.28, -0.22], [0.28, -0.22], [-0.28, 0.22], [0.28, 0.22]].forEach(function (p) { B.z(0.11, 0.11, 0.06, p[0], 0.5 - 0.03, p[1], F.schwarz, { rx: PI / 2, seg: 10 }); });
} });
typ('sandkasten', { form: 'box', laut: 'weich', bau: function (B) {
  B.q(2.64, 0.26, 2.64, 0, 0, 0, F.sand, { rund: 0.05, rau: 0.95 });
  [-1.41, 1.41].forEach(function (e) { B.q(3.0, 0.36, 0.18, 0, 0, e, F.holz, { rund: 0.04 }); B.q(0.18, 0.36, 2.64, e, 0, 0, F.holz, { rund: 0.04 }); });
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { B.q(0.5, 0.06, 0.5, p[0] * 1.22, 0.36, p[1] * 1.22, F.hellholz, { rund: 0.02, ry: PI / 4 }); });
  B.k(0.62, 0.35, 0.22, -0.3, F.sand, { sy: 0.45, rau: 0.95 }); B.k(0.32, -0.6, 0.24, 0.5, 0xe8c27a, { sy: 0.5, rau: 0.95 });
  B.l([[0.1, 0], [0.13, 0.22], [0.12, 0.22], [0.09, 0.02]], -0.65, 0.26, -0.55, F.rot, { seg: 10 });
  B.q(0.08, 0.03, 0.42, 0.75, 0.3, 0.55, F.blau, { ry: 0.6, rund: 0.01 });
} });
typ('klettergeruest', { form: 'box', laut: 'metall', wert: 2, bau: function (B) {
  var n = 3, s = 1.25, hoch = [0.8, 1.6, 2.4], c = 0;
  for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) B.z(0.05, 0.05, 2.45, i * s, 0, j * s, BUNT[(c++) % BUNT.length], { seg: 6, met: 0.3, rau: 0.4 });
  hoch.forEach(function (y, k) {
    for (var j2 = -1; j2 <= 1; j2++) {
      if (k < 2 && j2 === 0) continue;
      B.z(0.04, 0.04, 2 * s, 0, y - s, j2 * s, BUNT[(k * 3 + j2 + 4) % BUNT.length], { rz: PI / 2, seg: 6, met: 0.3, rau: 0.4 });
      B.z(0.04, 0.04, 2 * s, j2 * s, y - s, 0, BUNT[(k * 3 + j2 + 6) % BUNT.length], { rx: PI / 2, seg: 6, met: 0.3, rau: 0.4 });
    }
  });
  B.z(0.02, 0.02, 0.8, s, 2.45, s, F.dunkelgrau, { seg: 4 });
  var fahne = new T.Shape(); fahne.moveTo(0, 0); fahne.lineTo(0.45, -0.14); fahne.lineTo(0, -0.28);
  B.e(fahne, 0.03, s, 3.2, s, F.gelb);
} });
typ('trampolin', { form: 'zyl', laut: 'weich', wert: 2, farben: [0x1e88e5, 0x43a047, 0xe53935, 0x8e24aa], bau: function (B) {
  for (var i = 0; i < 6; i++) { var a = i * PI / 3; B.z(0.04, 0.04, 0.7, Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5, F.metall, { seg: 5 }); }
  B.z(1.48, 1.48, 0.03, 0, 0.66, 0, F.schwarz, { seg: 28 });
  B.t(1.6, 0.17, 0, 0.72, 0, W, { rx: PI / 2, segR: 28 });
  B.t(0.7, 0.012, 0, 0.695, 0, 0xf6f6f2, { rx: PI / 2, segR: 20 });
} });
typ('drehscheibe', { form: 'zyl', laut: 'metall', bau: function (B) {
  B.z(0.25, 0.32, 0.25, 0, 0, 0, F.grau, { seg: 10 });
  B.z(1.3, 1.3, 0.12, 0, 0.25, 0, F.metall, { seg: 24 });
  for (var j = 0; j < 6; j++) B.k(1.26, 0, 0.37, 0, j % 2 ? F.gelb : F.rot, { sy: 0.03, thL: PI / 2, phi0: j * PI / 3, phiL: PI / 3 });
  B.z(0.05, 0.05, 0.95, 0, 0.37, 0, F.dunkelgrau, { seg: 6 });
  B.t(0.78, 0.035, 0, 1.0, 0, F.blau, { rx: PI / 2, segR: 20 });
  for (var k = 0; k < 4; k++) { var b = k * PI / 2 + PI / 4, cx = Math.cos(b) * 0.78, cz = Math.sin(b) * 0.78; B.z(0.03, 0.03, 0.63, cx, 0.37, cz, F.blau, { seg: 5 }); stange(B, [0, 1.3, 0], [cx, 1.0, cz], 0.03, F.blau); }
} });
typ('tischtennis', { form: 'box', laut: 'stein', bau: function (B) {
  [-0.8, 0.8].forEach(function (x) { B.q(0.22, 0.68, 0.95, x, 0, 0, F.beton, { rund: 0.04 }); });
  B.q(2.74, 0.07, 1.52, 0, 0.68, 0, 0x1f5f99, { rund: 0.02 });
  B.q(2.74, 0.006, 0.03, 0, 0.75, 0, F.weiss, { rund: 0 });
  [-0.745, 0.745].forEach(function (z) { B.q(2.74, 0.006, 0.03, 0, 0.75, z, F.weiss, { rund: 0 }); });
  [-1.355, 1.355].forEach(function (x) { B.q(0.03, 0.006, 1.52, x, 0.75, 0, F.weiss, { rund: 0 }); });
  B.q(0.03, 0.16, 1.62, 0, 0.75, 0, 0xdde3ea, { rund: 0 }); B.q(0.035, 0.025, 1.64, 0, 0.9, 0, F.weiss, { rund: 0 });
} });
typ('spielhaus', { form: 'box', laut: 'holz', wert: 2, farben: PASTELL, bau: function (B) {
  [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]].forEach(function (p) { B.z(0.07, 0.07, 1.25, p[0], 0, p[1], F.holz, { seg: 6 }); });
  B.q(1.7, 0.1, 1.7, 0, 1.2, 0, F.hellholz, { rund: 0.02 });
  B.q(1.5, 1.05, 1.5, 0, 1.3, 0, W, { fenster: [0.42, 0.36], rund: 0.03 });
  B.d(1.9, 0.75, 1.85, 0, 2.35, 0, F.rot);
  B.q(0.4, 0.62, 0.04, 0.2, 1.3, 0.76, F.dunkelholz, { rund: 0.02 });
  stange(B, [-1.45, 0, -0.25], [-0.85, 1.22, -0.25], 0.035, F.holz); stange(B, [-1.45, 0, 0.25], [-0.85, 1.22, 0.25], 0.035, F.holz);
  for (var i = 1; i < 4; i++) sprosse(B, -1.45 + 0.6 * i / 4, 1.22 * i / 4, 0.5);
  var a = Math.atan2(1.1, 1.5);
  B.q(Math.hypot(1.5, 1.1), 0.05, 0.55, 1.6, 0.62, 0, F.gelb, { rz: -a, rund: 0.02, rau: 0.3 });
} });
typ('kreide', { form: 'box', laut: 'weich', farben: [0xff8fab, 0x74c0fc, 0xffe066, 0x8ce99a, 0xd0bfff, 0xffffff], bau: function (B) {
  B.z(0.075, 0.075, 0.48, 0, 0.075 - 0.24, 0, W, { rz: PI / 2, seg: 8, rau: 0.95 });
} });
typ('foermchen', { form: 'zyl', laut: 'weich', farben: [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047, 0xff7043, 0xec407a], bau: function (B) {
  B.e(stern(5, 0.27, 0.13), 0.14, 0, 0.07, 0, W, { rx: -PI / 2, fase: 0.025, rau: 0.4 });
} });
typ('frisbee', { form: 'zyl', laut: 'weich', farben: [0xff7043, 0x00acc1, 0xfdd835, 0xec407a, 0x43a047], bau: function (B) {
  B.l([[0, 0.075], [0.22, 0.068], [0.3, 0.04], [0.3, 0.0], [0.26, 0.01]], 0, 0, 0, W, { seg: 18, rau: 0.35 });
  B.t(0.15, 0.008, 0, 0.076, 0, F.weiss, { rx: PI / 2, segR: 14 });
} });
typ('bobbycar', { form: 'box', laut: 'metall', farben: [0xe53935, 0x1e88e5, 0xfdd835, 0xec407a], bau: function (B) {
  B.q(0.72, 0.2, 0.32, 0, 0.09, 0, W, { rund: 0.09, rau: 0.35 });
  B.q(0.24, 0.12, 0.28, -0.14, 0.27, 0, W, { rund: 0.05, rau: 0.35 });
  B.z(0.014, 0.014, 0.14, 0.2, 0.27, 0, F.schwarz, { rz: -0.4, seg: 4 }); B.t(0.07, 0.014, 0.24, 0.41, 0, F.schwarz, { ry: PI / 2, rz: 0.4 });
  [[-0.24, -0.17], [0.24, -0.17], [-0.24, 0.17], [0.24, 0.17]].forEach(function (p) { B.z(0.075, 0.075, 0.05, p[0], 0.075 - 0.025, p[1], F.schwarz, { rx: PI / 2, seg: 10 }); });
  [-0.09, 0.09].forEach(function (z) { B.k(0.035, 0.36, 0.2, z, F.lampe, { leucht: 1, seg: 6 }); });
} });
typ('drachen', { form: 'box', laut: 'weich', farben: [0xe53935, 0x1e88e5, 0xfdd835, 0x8e24aa, 0x43a047], bau: function (B) {
  var s = new T.Shape(); s.moveTo(0, 0.5); s.lineTo(0.33, 0.1); s.lineTo(0, -0.42); s.lineTo(-0.33, 0.1); s.lineTo(0, 0.5);
  B.e(s, 0.02, 0, 0.03, 0, W, { rx: -PI / 2, rau: 0.8 });
  B.q(0.66, 0.02, 0.025, 0, 0.045, -0.1, F.hellholz, { rund: 0 }); B.q(0.025, 0.02, 0.9, 0, 0.045, -0.04, F.hellholz, { rund: 0 });
  B.r([[0, 0.02, 0.42], [0.12, 0.02, 0.62], [-0.06, 0.02, 0.82], [0.1, 0.02, 1.02]], 0.008, F.weiss, { seg: 12 });
  [[0.1, 0.6], [-0.03, 0.81], [0.08, 1.0]].forEach(function (p, i) { B.k(0.045, p[0], 0.025, p[1], [F.rot, F.gelb, F.blau][i], { sx: 1.8, sy: 0.35, seg: 6 }); });
} });
/* 👑 Riesen-Kletterturm mit Wendel-Rutsche */
function kletterturm(B) {
  var BU = [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047];
  [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]].forEach(function (p) { B.z(0.28, 0.3, 9.2, p[0], 0, p[1], F.holz, { seg: 10 }); });
  [3, 6].forEach(function (y, k) {
    B.q(4.3, 0.3, 4.3, 0, y, 0, F.hellholz, { rund: 0.06 });
    B.q(4.3, 1.1, 0.16, 0, y + 0.3, 2.07, BU[k * 2], { rund: 0.06 }); B.q(4.3, 1.1, 0.16, 0, y + 0.3, -2.07, BU[k * 2 + 1], { rund: 0.06 });
    B.q(0.16, 1.1, 4.3, 2.07, y + 0.3, 0, BU[(k * 2 + 2) % 4], { rund: 0.06 }); B.q(0.16, 1.1, 4.3, -2.07, y + 0.3, 0, BU[(k * 2 + 3) % 4], { rund: 0.06 });
    [-1, 0, 1].forEach(function (i) { B.k(0.28, i * 1.2, y + 0.85, 2.17, F.weiss, { sz: 0.25, seg: 10 }); });
  });
  B.q(4.3, 0.3, 4.3, 0, 9, 0, F.hellholz, { rund: 0.06 });
  B.q(3.8, 2.3, 3.8, 0, 9.3, 0, F.creme, { fenster: [0.95, 0.85], rund: 0.06 });
  B.p(5.4, 3.0, 5.4, 0, 11.6, 0, F.rot);
  B.z(0.07, 0.07, 2.2, 0, 14.3, 0, F.dunkelgrau, { seg: 6 });
  var wimpel = new T.Shape(); wimpel.moveTo(0, 0); wimpel.lineTo(1.1, -0.35); wimpel.lineTo(0, -0.7);
  B.e(wimpel, 0.06, 0.05, 16.4, 0, F.gelb);
  // Kletterwand vorn mit bunten Griffen
  B.q(3.6, 3.0, 0.16, 0, 0, -2.3, 0xffd166, { rund: 0.05 });
  for (var g = 0; g < 16; g++) B.k(0.14, -1.5 + (g % 4) * 1.0 + (Math.floor(g / 4) % 2) * 0.45, 0.4 + Math.floor(g / 4) * 0.65, -2.42, BU[g % 4], { sx: 1.3, sy: 0.85, seg: 8 });
  // Leiter rechts
  stange(B, [2.6, 0, -0.5], [2.1, 3.05, -0.5], 0.07, F.holz); stange(B, [2.6, 0, 0.5], [2.1, 3.05, 0.5], 0.07, F.holz);
  for (var i = 1; i < 7; i++) B.z(0.05, 0.05, 1.0, 2.6 - 0.5 * i / 7, 3.05 * i / 7 - 0.5, 0, F.hellholz, { rx: PI / 2, seg: 5 });
  // Wendel-Rutsche rundherum: oben vom Turm-Häuschen bis auf den Boden
  var pkt = [[Math.cos(PI * 0.25) * 1.7, 9.45, Math.sin(PI * 0.25) * 1.7]], n = 28;
  for (var j = 0; j <= n; j++) { var t = j / n, a = PI * 0.25 + t * PI * 2.6, r = 3.55; pkt.push([Math.cos(a) * r, 9.1 - t * 8.4, Math.sin(a) * r]); }
  var e = pkt[pkt.length - 1]; pkt.push([e[0] * 1.15, 0.55, e[2] * 1.15]);
  B.r(pkt, 0.55, 0x1e88e5, { seg: 60, rad: 12, rau: 0.25 });
  B.r(pkt.map(function (q) { return [q[0], q[1] + 0.5, q[2]]; }), 0.06, F.gelb, { seg: 60, rad: 5 });
}
typ('riesenturm', { form: 'box', laut: 'riesig', wert: 3, boss: 'la torre de escalada gigante', bau: kletterturm });

/* =====================================================================
   🛒 SUPERMARKT (Einkaufswagen schauen nach +x)
   ===================================================================== */
var WARE = [0xe53935, 0xfdd835, 0x1e88e5, 0x43a047, 0xff7043, 0x8e24aa, 0x00acc1, 0xffffff, 0xec407a, 0x6d4c41];
typ('dose', { form: 'zyl', laut: 'metall', farben: [0xe53935, 0x1e88e5, 0x43a047, 0xfdd835, 0xff7043, 0x8e24aa], bau: function (B) {
  B.z(0.105, 0.105, 0.025, 0, 0, 0, F.metall, { seg: 14 });
  B.z(0.11, 0.11, 0.2, 0, 0.022, 0, W, { seg: 14, rau: 0.4 });
  B.z(0.112, 0.112, 0.05, 0, 0.09, 0, F.weiss, { seg: 14, rau: 0.5 });
  B.z(0.105, 0.105, 0.025, 0, 0.222, 0, F.metall, { seg: 14 });
  B.t(0.03, 0.006, 0.04, 0.249, 0, F.hellgrau, { rx: PI / 2, segR: 8 });
} });
typ('milchtuete', { form: 'box', laut: 'weich', farben: [0x1e88e5, 0xe53935, 0x43a047, 0xff7043], bau: function (B) {
  B.q(0.2, 0.34, 0.2, 0, 0, 0, F.weiss, { rund: 0.01 });
  B.q(0.205, 0.13, 0.205, 0, 0.08, 0, W, { rund: 0.01 });
  B.k(0.05, 0.103, 0.24, 0, F.weiss, { sx: 0.2, seg: 10 }); B.k(0.035, 0.105, 0.24, 0, 0x222222, { sx: 0.15, seg: 8 });   // Kuh-Fleck
  B.d(0.2, 0.08, 0.2, 0, 0.34, 0, F.weiss);
  B.z(0.025, 0.025, 0.03, 0.05, 0.36, 0.05, W, { seg: 8 });
} });
typ('brot', { form: 'box', laut: 'weich', bau: function (B) {
  B.q(0.5, 0.2, 0.28, 0, 0, 0, 0xc98a45, { rund: 0.09, rau: 0.9 });
  B.k(0.2, 0, 0.16, 0, 0xb5733a, { sx: 1.2, sy: 0.4, sz: 0.65, rau: 0.9 });
  [-0.13, 0, 0.13].forEach(function (x) { B.q(0.035, 0.02, 0.2, x, 0.235, 0, 0xf0c98d, { ry: 0.5, rund: 0.008 }); });
} });
typ('kaese', { form: 'box', laut: 'weich', bau: function (B) {
  var s = new T.Shape(); s.moveTo(-0.17, -0.16); s.lineTo(0.22, 0); s.lineTo(-0.17, 0.16); s.lineTo(-0.17, -0.16);
  B.e(s, 0.15, 0, 0.075, 0, 0xffd54a, { rx: -PI / 2, fase: 0.012, rau: 0.6 });
  [[-0.08, -0.06, 0.03], [0.02, 0.03, 0.022], [-0.1, 0.08, 0.025], [0.08, -0.01, 0.018]].forEach(function (p) { B.k(p[2], p[0], 0.152, p[1], 0xe0a92a, { sy: 0.35, seg: 8 }); });
  B.k(0.03, -0.172, 0.07, 0.02, 0xe0a92a, { sx: 0.3, seg: 8 });
} });
typ('muesli', { form: 'box', laut: 'weich', farben: [0xff7043, 0x43a047, 0x8e24aa, 0xfdd835, 0x1e88e5], bau: function (B) {
  B.q(0.28, 0.4, 0.09, 0, 0, 0, W, { rund: 0.01 });
  B.q(0.2, 0.15, 0.092, 0, 0.17, 0, F.weiss, { rund: 0.005 });
  B.z(0.05, 0.05, 0.004, 0, 0.29, 0.046, F.gelb, { rx: PI / 2, seg: 12 });
  B.k(0.065, 0, 0.21, 0.047, 0x8d6e63, { sz: 0.15, phiL: PI, seg: 10 });   // Schüssel
} });
typ('eierkarton', { form: 'box', laut: 'weich', bau: function (B) {
  B.q(0.36, 0.07, 0.15, 0, 0, 0, 0xc7b299, { rund: 0.02, rau: 0.95 });
  for (var i = 0; i < 3; i++) for (var j = 0; j < 2; j++) B.k(0.04, -0.11 + i * 0.11, 0.1, -0.035 + j * 0.07, j ? 0xfff3e0 : 0xf3d9b1, { sy: 1.3, seg: 10 });
  B.q(0.36, 0.06, 0.15, 0, 0.0, -0.17, 0xd8c7ad, { rx: 0.25, rund: 0.02, rau: 0.95 });   // offener Deckel
} });
typ('joghurt', { form: 'zyl', laut: 'weich', farben: [0xec407a, 0x1e88e5, 0xfdd835, 0x43a047, 0x8e24aa], bau: function (B) {
  B.l([[0, 0], [0.055, 0], [0.07, 0.12], [0, 0.12]], 0, 0, 0, F.weiss, { seg: 14 });
  B.z(0.0695, 0.0605, 0.07, 0, 0.025, 0, W, { seg: 14, rau: 0.4 });
  B.k(0.022, 0.06, 0.06, 0.03, F.weiss, { sx: 0.25, seg: 8 });   // kleine Frucht aufs Etikett
  B.z(0.075, 0.075, 0.008, 0, 0.12, 0, F.metall, { seg: 14 });
} });
typ('klopapier', { form: 'box', laut: 'weich', bau: function (B) {
  [[-0.065, -0.065], [0.065, -0.065], [-0.065, 0.065], [0.065, 0.065]].forEach(function (p) {
    B.z(0.062, 0.062, 0.12, p[0], 0, p[1], F.weiss, { seg: 12, rau: 0.95 });
    B.z(0.022, 0.022, 0.004, p[0], 0.12, p[1], 0xb08a5a, { seg: 8 });
  });
  B.q(0.27, 0.02, 0.06, 0, 0.12, 0, 0x74c0fc, { rund: 0.005, rau: 0.3 });   // Henkel der Folie
} });
typ('einkaufskorb', { form: 'box', laut: 'weich', farben: [0xe53935, 0x1e88e5, 0x43a047], bau: function (B) {
  B.q(0.46, 0.025, 0.3, 0, 0, 0, W, { rund: 0.01 });
  [-0.16, 0.16].forEach(function (z) { B.q(0.48, 0.24, 0.02, 0, 0, z, W, { rund: 0.008 }); });
  [-0.235, 0.235].forEach(function (x) { B.q(0.02, 0.24, 0.32, x, 0, 0, W, { rund: 0.008 }); });
  [-0.07, 0.07].forEach(function (x) { B.t(0.16, 0.012, x, 0.23, 0, F.schwarz, { bogen: PI, ry: PI / 2 }); });
  B.q(0.13, 0.17, 0.06, -0.12, 0.02, 0, 0xfdd835, { rund: 0.005 }); B.z(0.035, 0.035, 0.2, 0.06, 0.02, 0.05, 0x2e7d32, { seg: 8 }); B.k(0.06, 0.13, 0.09, -0.06, F.rot, { seg: 10 });
} });
/* Einkaufswagen: Drahtkorb aus Stäben, Räder, Griff hinten (-x) */
function wagen(B, voll) {
  [[-0.34, -0.21], [-0.34, 0.21], [0.36, -0.2], [0.36, 0.2]].forEach(function (p) { B.z(0.055, 0.055, 0.035, p[0], 0.055 - 0.0175 - 0.0, p[1], F.schwarz, { rx: PI / 2, seg: 10 }); });
  [-0.21, 0.21].forEach(function (z) { stange(B, [-0.42, 0.11, z], [0.4, 0.11, z], 0.014, F.metall); stange(B, [-0.36, 0.11, z], [-0.4, 0.42, z], 0.014, F.metall); stange(B, [0.36, 0.11, z], [0.42, 0.42, z], 0.014, F.metall); });
  B.q(0.66, 0.012, 0.4, 0, 0.15, 0, F.metall, { rund: 0 });
  B.q(0.86, 0.016, 0.5, 0, 0.42, 0, F.metall, { rund: 0 });
  var x0 = -0.43, x1 = 0.46, yU = 0.42, yO = 0.92, zA = 0.25, zO = 0.29, i;
  for (i = 0; i <= 8; i++) { var x = x0 + (x1 - x0) * i / 8; stange(B, [x, yU, -zA], [x - 0.04, yO, -zO], 0.008, F.metall); stange(B, [x, yU, zA], [x - 0.04, yO, zO], 0.008, F.metall); }
  for (i = 0; i <= 5; i++) { var z = -zA + 2 * zA * i / 5; stange(B, [x1, yU, z], [x1 + 0.06, yO, z * zO / zA], 0.008, F.metall); stange(B, [x0, yU, z], [x0 - 0.05, yO, z * zO / zA], 0.008, F.metall); }
  B.r([[x0 - 0.05, yO, -zO], [x1 + 0.06, yO, -zO], [x1 + 0.06, yO, zO], [x0 - 0.05, yO, zO], [x0 - 0.05, yO, -zO]], 0.013, F.metall, { seg: 16, rad: 6, offen: true });
  B.r([[x0 - 0.025, 0.67, -0.27], [x1 + 0.03, 0.67, -0.27], [x1 + 0.03, 0.67, 0.27], [x0 - 0.025, 0.67, 0.27], [x0 - 0.025, 0.67, -0.27]], 0.008, F.metall, { seg: 16, rad: 5, offen: true });
  stange(B, [x0 - 0.05, yO, -zO], [-0.58, 1.0, -0.27], 0.012, F.metall); stange(B, [x0 - 0.05, yO, zO], [-0.58, 1.0, 0.27], 0.012, F.metall);
  B.z(0.025, 0.025, 0.6, -0.58, 1.0 - 0.3, 0, W, { rx: PI / 2, seg: 10, rau: 0.35 });     // farbiger Griff
  if (voll) {
    B.q(0.24, 0.34, 0.09, -0.22, 0.44, -0.12, WARE[4], { rund: 0.01 }); B.q(0.2, 0.3, 0.09, -0.15, 0.44, 0.1, WARE[3], { rund: 0.01 });
    B.z(0.045, 0.045, 0.32, 0.05, 0.44, -0.1, 0x2e7d32, { seg: 10 }); B.z(0.045, 0.045, 0.3, 0.12, 0.44, -0.02, 0x1565c0, { seg: 10 });
    B.q(0.2, 0.32, 0.2, 0.22, 0.44, 0.13, F.weiss, { rund: 0.01 });
    B.streifen(0.15, 0.15, 0.6, 0.06, 0x4caf50, 0x2e7d32, 8);
    B.q(0.42, 0.11, 0.13, -0.05, 0.76, -0.02, 0xd9a05b, { rund: 0.05, ry: 0.4, rau: 0.9 });
  }
}
typ('einkaufswagen', { form: 'box', laut: 'metall', farben: [0xe53935, 0x1e88e5, 0x43a047, 0xfdd835], bau: function (B) { wagen(B, false); } });
typ('getraenkekiste', { form: 'box', laut: 'glas', farben: [0x1e88e5, 0xe53935, 0x43a047, 0xfdd835], bau: function (B) {
  B.q(0.4, 0.27, 0.3, 0, 0, 0, W, { rund: 0.025, rau: 0.45 });
  [-0.201, 0.201].forEach(function (x) { B.q(0.004, 0.04, 0.12, x, 0.19, 0, F.schwarz, { rund: 0 }); });
  for (var i = 0; i < 4; i++) for (var j = 0; j < 3; j++) { var x = -0.15 + i * 0.1, z = -0.1 + j * 0.1; B.z(0.022, 0.034, 0.13, x, 0.22, z, (i + j) % 2 ? 0x2e7d32 : 0x6d4c41, { seg: 8, rau: 0.15 }); B.z(0.024, 0.024, 0.02, x, 0.35, z, F.gold, { seg: 8 }); }
} });
typ('aufsteller', { form: 'box', laut: 'holz', bau: function (B) {
  [-1, 1].forEach(function (e) { B.q(0.5, 0.72, 0.03, 0, 0.02, e * 0.11, F.rot, { rx: -e * 0.17, rund: 0.01 }); });
  [-1, 1].forEach(function (e) { B.e(stern(8, 0.19, 0.12), 0.02, 0, 0.44, e * 0.125, F.gelb, { rx: -e * 0.17 }); });
  B.q(0.52, 0.05, 0.05, 0, 0.71, 0, F.dunkelrot, { rund: 0.01 });
} });
typ('obststand', { form: 'box', laut: 'holz', wert: 2, bau: function (B) {
  B.q(1.6, 0.5, 0.9, 0, 0, 0, F.holz, { rund: 0.03 });
  B.q(1.62, 0.08, 0.92, 0, 0.42, 0, F.dunkelholz, { rund: 0.02 });
  var fr = [[0xe53935, 0.07], [0xff9800, 0.07], [0xfdd835, 0.06], [0x7cb342, 0.065]];
  fr.forEach(function (f, i) {
    var cx = -0.6 + i * 0.4;
    B.q(0.38, 0.12, 0.84, cx, 0.5, 0, F.hellholz, { rund: 0.015 });
    for (var a = 0; a < 2; a++) for (var b = 0; b < 5; b++) B.k(f[1], cx - 0.08 + a * 0.16, 0.62 + f[1] * 0.8 + (b % 2) * 0.02, -0.32 + b * 0.16, f[0], { seg: 10, rau: 0.45 });
    B.z(0.008, 0.008, 0.25, cx, 0.62, 0.4, F.holz, { seg: 4 }); B.q(0.14, 0.09, 0.01, cx, 0.86, 0.4, F.weiss, { rund: 0 });
  });
} });
typ('kuehltruhe', { form: 'box', laut: 'metall', wert: 2, bau: function (B) {
  B.q(2.2, 0.78, 0.9, 0, 0, 0, F.weiss, { rund: 0.06, rau: 0.35 });
  B.q(2.21, 0.12, 0.91, 0, 0.12, 0, F.blau, { rund: 0.02 });
  B.q(2.02, 0.02, 0.72, 0, 0.77, 0, 0xcfe8f7, { rund: 0 });
  for (var i = 0; i < 7; i++) for (var j = 0; j < 2; j++) B.q(0.22, 0.12 + ((i + j) % 3) * 0.03, 0.28, -0.84 + i * 0.28, 0.78, -0.17 + j * 0.34, WARE[(i * 2 + j) % WARE.length], { rund: 0.01 });
  B.r([[-1.08, 0.8, -0.43], [1.08, 0.8, -0.43], [1.08, 0.8, 0.43], [-1.08, 0.8, 0.43], [-1.08, 0.8, -0.43]], 0.03, F.metall, { seg: 16, rad: 6, offen: true });
} });
typ('kasse', { form: 'box', laut: 'metall', wert: 2, farben: [0xe53935, 0x1e88e5, 0x43a047], bau: function (B) {
  B.q(2.6, 0.8, 0.75, 0, 0, 0, F.hellgrau, { rund: 0.04 });
  B.q(2.62, 0.3, 0.02, 0, 0.12, 0.376, W, { rund: 0 });
  B.q(1.5, 0.03, 0.5, -0.45, 0.8, 0, F.schwarz, { rund: 0.01, rau: 0.9 });
  B.q(0.04, 0.05, 0.46, -0.15, 0.83, 0, F.gelb, { rund: 0.01 });
  B.q(0.3, 0.02, 0.3, 0.55, 0.8, 0, 0x263238, { rund: 0, rau: 0.1 });
  B.q(0.36, 0.2, 0.3, 1.0, 0.8, 0.12, F.dunkelgrau, { rund: 0.02 });
  B.q(0.3, 0.22, 0.03, 1.0, 1.0, 0.26, 0x1b2a3a, { rx: -0.35, rund: 0 });
  B.z(0.025, 0.025, 1.05, 1.22, 0.8, -0.3, F.metall, { seg: 6 });
  B.q(0.32, 0.24, 0.08, 1.22, 1.82, -0.3, W, { rund: 0.02 }); B.k(0.07, 1.22, 1.94, -0.25, F.lampe, { leucht: 1, sz: 0.4, seg: 8 });
  B.q(0.18, 0.16, 0.14, -0.9, 0.83, 0.1, WARE[0], { rund: 0.01 }); B.z(0.04, 0.04, 0.22, -0.6, 0.83, -0.08, 0x1565c0, { seg: 8 }); B.k(0.08, -0.35, 0.91, 0.1, 0xff9800, { seg: 10 });
} });
typ('regal_markt', { form: 'box', laut: 'holz', wert: 2, farben: [0xe53935, 0x1e88e5, 0x43a047, 0xff7043, 0x8e24aa], bau: function (B) {
  B.q(4.0, 0.12, 0.9, 0, 0, 0, F.dunkelgrau, { rund: 0.02 });
  B.q(4.0, 1.75, 0.06, 0, 0.12, 0, F.hellgrau, { rund: 0.01 });
  [-1.98, 1.98].forEach(function (x) { B.q(0.06, 1.85, 0.92, x, 0, 0, F.hellgrau, { rund: 0.01 }); });
  var boeden = [0.12, 0.6, 1.06, 1.5];
  boeden.forEach(function (y, i) {
    if (i) B.q(3.9, 0.035, 0.88, 0, y, 0, F.weiss, { rund: 0 });
    [-1, 1].forEach(function (s) {
      for (var j = 0; j < 13; j++) {
        var x = -1.8 + j * 0.3, c = WARE[(i * 5 + j * 3 + (s > 0 ? 2 : 0)) % WARE.length], y0 = y + (i ? 0.035 : 0);
        if ((i + j) % 3 === 2) B.z(0.085, 0.085, 0.24, x, y0, s * 0.24, c, { seg: 8, rau: 0.4 });
        else B.q(0.24, 0.22 + ((j + i) % 4) * 0.05, 0.32, x, y0, s * 0.23, c, { rund: 0 });
      }
    });
  });
  B.q(4.0, 0.24, 0.1, 0, 1.87, 0, W, { rund: 0.02 });
} });
/* 👑 Riesen-Einkaufswagen – randvoll */
typ('riesenwagen', { form: 'box', laut: 'riesig', wert: 3, boss: 'el carrito gigante', farben: [0xe53935], bau: function (B) {
  wagen(B, true);
  B.q(0.24, 0.4, 0.1, -0.3, 0.6, 0.02, 0x8e24aa, { rund: 0.01, rz: 0.2 }); B.q(0.22, 0.36, 0.1, 0.32, 0.6, -0.16, 0xfdd835, { rund: 0.01, rz: -0.25 });
  B.r([[0.0, 0.86, 0.12], [0.08, 0.9, 0.18], [0.18, 0.88, 0.2]], 0.035, 0xffe135, { seg: 8, rad: 8 }); B.r([[0.0, 0.84, 0.18], [0.09, 0.88, 0.24], [0.19, 0.86, 0.25]], 0.035, 0xffe135, { seg: 8, rad: 8 });
  B.z(0.11, 0.11, 0.24, -0.08, 0.78, 0.14, F.weiss, { seg: 12 }); B.z(0.11, 0.11, 0.05, -0.08, 0.86, 0.14, 0x1e88e5, { seg: 12 });
  B.k(0.1, 0.33, 0.9, 0.12, 0xff9800, { seg: 10 }); B.k(0.09, 0.25, 0.94, -0.02, F.rot, { seg: 10 });
  B.e(stern(5, 0.12, 0.05), 0.03, 0, 1.0, 0, F.gold, { rx: 0 });
} });

/* =====================================================================
   🚂 BAHNHOF (alle Züge schauen nach +x)
   ===================================================================== */
var SCH = 0x22303d, RAD = 0x2b2b2b, DUNKEL = 0x263238;
// zwei Räder auf einer Achse (Achse entlang z), Mitte der Räder auf Höhe r
function radsatz(B, x, r, spur, f) {
  [-1, 1].forEach(function (s) {
    B.z(r, r, 0.14, x, r - 0.07, s * spur, f || RAD, { rx: PI / 2, seg: 14 });
    B.z(r * 0.45, r * 0.45, 0.16, x, r - 0.08, s * spur, F.metall, { rx: PI / 2, seg: 10 });
  });
}
function puffer(B, x, y) { [-0.75, 0.75].forEach(function (z) { B.z(0.15, 0.15, 0.3, x, y - 0.15, z, F.dunkelgrau, { rz: PI / 2, seg: 10 }); }); }
/* Regionalzug: zwei Wagen, vorn und hinten eine runde Spitze – kann vorwärts wie rückwärts fahren */
typ('triebwagen', { form: 'box', laut: 'metall', wert: 2, ganz: true, farben: [0xe53935, 0x1e88e5, 0x43a047, 0xff7043], bau: function (B) {
  var L2 = 6.8;
  [-1, 1].forEach(function (s) {
    var cx = s * (L2 / 2 + 0.15), xb = s * (L2 + 0.15), phi0 = s > 0 ? PI / 2 : -PI / 2;
    B.q(L2, 2.7, 2.6, cx, 0.75, 0, W, { rund: 0.3 });
    B.q(L2 + 0.02, 0.3, 2.62, cx, 1.0, 0, F.weiss, { rund: 0.05 });
    B.q(L2 - 1.0, 0.85, 2.64, cx, 2.0, 0, SCH, { rund: 0.06, rau: 0.1, met: 0.4 });
    B.q(1.0, 2.05, 2.66, cx, 0.95, 0, F.hellgrau, { rund: 0.04 });
    B.q(0.55, 0.75, 2.68, cx, 1.95, 0, SCH, { rund: 0.04, rau: 0.1, met: 0.4 });
    B.q(2.2, 0.32, 1.5, cx - s * 1.2, 3.45, 0, F.hellgrau, { rund: 0.08 });
    B.k(1.3, xb, 2.1, 0, W, { sx: 0.7, sy: 1.04, sz: 1.0, phi0: phi0, phiL: PI, seg: 22 });
    B.k(1.31, xb, 2.15, 0, SCH, { sx: 0.71, sy: 1.0, sz: 0.86, phi0: phi0, phiL: PI, th0: 0.3, thL: 0.72, seg: 20, rau: 0.1, met: 0.4 });
    [-0.72, 0.72].forEach(function (z) { B.k(0.13, s * (L2 + 0.72), 1.3, z, F.lampe, { sx: 0.5, leucht: 1, rau: 0.1 }); });
  });
  B.q(0.5, 2.3, 2.1, 0, 0.95, 0, F.dunkelgrau, { rund: 0.05 });   // Faltenbalg zwischen den Wagen
  [-5.3, 0, 5.3].forEach(function (x) { B.q(2.6, 0.5, 2.0, x, 0.35, 0, 0x37474f, { rund: 0.06 }); radsatz(B, x - 0.8, 0.42, 1.0); radsatz(B, x + 0.8, 0.42, 1.0); });
  stange(B, [1.4, 3.45, 0], [2.2, 4.05, 0], 0.04, F.dunkelgrau); stange(B, [2.2, 4.05, 0], [1.6, 4.55, 0], 0.04, F.dunkelgrau);   // Stromabnehmer
  B.q(0.25, 0.05, 1.6, 1.6, 4.55, 0, F.dunkelgrau, { rund: 0 });
} });
/* Dampflok (bunt, wie aus dem Bilderbuch) – erst schluckbar, wenn sie ganz ins Loch passt (ganz: true) */
function dampflok(B) {
  B.q(7.4, 0.45, 2.0, -0.1, 0.55, 0, F.rot, { rund: 0.05 });
  [[-2.3, 0.55], [0.0, 0.75], [1.55, 0.75], [2.95, 0.45]].forEach(function (w) { radsatz(B, w[0], w[1], 1.12, F.rot); });
  [-1.24, 1.24].forEach(function (z) { B.q(1.7, 0.12, 0.06, 0.78, 0.68, z, F.metall, { rund: 0.02 }); });
  B.z(0.95, 0.95, 3.9, 1.05, 2.0 - 1.95, 0, W, { rz: PI / 2, seg: 22 });                                   // Kessel
  [0.1, 1.2, 2.3].forEach(function (x) { B.t(0.965, 0.045, x, 2.0, 0, F.gold, { ry: PI / 2, segR: 24 }); });
  B.z(0.98, 0.98, 0.7, 3.15, 2.0 - 0.35, 0, DUNKEL, { rz: PI / 2, seg: 22 });                                // Rauchkammer
  B.z(0.85, 0.85, 0.08, 3.54, 2.0 - 0.04, 0, 0x37474f, { rz: PI / 2, seg: 20 });
  B.t(0.55, 0.05, 3.58, 2.0, 0, F.gold, { ry: PI / 2, segR: 20 }); B.k(0.12, 3.6, 2.0, 0, F.gold);
  B.z(0.32, 0.24, 1.0, 3.0, 2.8, 0, DUNKEL, { seg: 12 }); B.z(0.45, 0.38, 0.22, 3.0, 3.72, 0, DUNKEL, { seg: 12 });   // Schornstein
  B.k(0.42, 1.6, 2.9, 0, F.gold, { sy: 0.85 }); B.k(0.32, 0.4, 2.9, 0, W, { sy: 0.8 });
  B.k(0.17, 3.55, 3.05, 0, F.lampe, { leucht: 1, rau: 0.1 }); B.z(0.2, 0.2, 0.3, 3.4, 3.05 - 0.15, 0, DUNKEL, { rz: PI / 2, seg: 10 });
  var rae = new T.Shape(); rae.moveTo(3.45, 0.12); rae.lineTo(4.05, 0.12); rae.lineTo(3.45, 0.95); rae.lineTo(3.45, 0.12);
  B.e(rae, 2.0, 0, 0, 0, F.rot);                                                                               // Schienenräumer
  B.q(0.2, 0.35, 2.3, 3.5, 0.8, 0, F.rot, { rund: 0.03 }); puffer(B, 3.75, 1.05);
  B.q(1.9, 2.3, 2.4, -1.85, 1.0, 0, W, { rund: 0.08 });                                                       // Führerhaus
  B.q(0.8, 0.75, 2.44, -1.85, 2.25, 0, SCH, { rund: 0.05, rau: 0.1, met: 0.4 });
  [-0.7, 0.7].forEach(function (z) { B.z(0.22, 0.22, 0.06, -0.88, 2.78 - 0.03, z, SCH, { rz: PI / 2, seg: 14 }); });
  B.q(2.3, 0.16, 2.7, -1.85, 3.3, 0, DUNKEL, { rund: 0.07 });
  B.q(1.0, 1.4, 2.2, -3.3, 1.0, 0, W, { rund: 0.06 }); B.q(0.9, 0.3, 2.0, -3.3, 2.3, 0, 0x1c1c1c, { rund: 0.12, rau: 1 });   // Kohlen
  B.q(0.2, 0.35, 2.3, -3.85, 0.8, 0, F.rot, { rund: 0.03 }); puffer(B, -4.1, 1.05);
  B.k(0.38, 3.0, 4.32, 0, 0xf2f2f2, { seg: 10 }); B.k(0.5, 3.05, 4.9, 0.05, 0xf2f2f2, { seg: 10 });
}
/* 👑 Riesen-Dampflok: kurz und pummelig wie im Bilderbuch (etwa doppelt so lang wie breit – lange Dinger
   lägen sonst wie eine Brücke über dem Loch), Gold-Stern vorn, Nummernschilder, dicke Dampfwolke nach oben */
function riesenlok(B) {
  B.q(5.2, 0.5, 2.4, 0.1, 0.6, 0, F.rot, { rund: 0.06 });
  [[-1.5, 0.66], [0.05, 0.78], [1.6, 0.66]].forEach(function (w) { radsatz(B, w[0], w[1], 1.3, F.rot); });
  [-1.43, 1.43].forEach(function (z) { B.q(3.1, 0.14, 0.07, 0.05, 0.7, z, F.metall, { rund: 0.02 }); });
  B.z(1.15, 1.15, 2.6, 1.0, 2.25 - 1.3, 0, W, { rz: PI / 2, seg: 26 });
  [0.2, 1.1, 1.9].forEach(function (x) { B.t(1.165, 0.05, x, 2.25, 0, F.gold, { ry: PI / 2, segR: 28 }); });
  B.z(1.18, 1.18, 0.5, 2.5, 2.25 - 0.25, 0, DUNKEL, { rz: PI / 2, seg: 26 });
  B.z(1.0, 1.0, 0.08, 2.77, 2.25 - 0.04, 0, 0x37474f, { rz: PI / 2, seg: 24 });
  B.t(0.7, 0.06, 2.8, 2.25, 0, F.gold, { ry: PI / 2, segR: 24 });
  B.e(stern(5, 0.42, 0.17), 0.08, 2.84, 2.25, 0, F.gold, { ry: PI / 2 });
  B.z(0.42, 0.32, 0.8, 2.3, 3.1, 0, DUNKEL, { seg: 14 }); B.z(0.6, 0.46, 0.28, 2.3, 3.85, 0, DUNKEL, { seg: 14 });
  B.k(0.5, 1.2, 3.3, 0, F.gold, { sy: 0.85 }); B.k(0.36, 0.25, 3.3, 0, W, { sy: 0.8 });
  B.k(0.2, 2.8, 3.45, 0, F.lampe, { leucht: 1, rau: 0.1 });
  var rae = new T.Shape(); rae.moveTo(2.7, 0.14); rae.lineTo(3.3, 0.14); rae.lineTo(2.7, 1.05); rae.lineTo(2.7, 0.14);
  B.e(rae, 2.3, 0, 0, 0, F.rot);
  B.q(0.2, 0.4, 2.7, 2.75, 0.85, 0, F.rot, { rund: 0.03 });
  B.q(2.3, 2.5, 2.9, -1.3, 1.1, 0, W, { rund: 0.1 });                                          // Führerhaus
  B.q(1.0, 0.8, 2.94, -1.3, 2.3, 0, SCH, { rund: 0.05, rau: 0.1, met: 0.4 });
  [-0.8, 0.8].forEach(function (z) { B.z(0.24, 0.24, 0.06, -0.12, 3.05 - 0.03, z, SCH, { rz: PI / 2, seg: 14 }); });
  B.q(2.7, 0.2, 3.2, -1.3, 3.6, 0, DUNKEL, { rund: 0.09 });
  [-1.47, 1.47].forEach(function (z) { B.q(0.9, 0.5, 0.04, -1.3, 1.6, z, F.gold, { rund: 0.02 }); B.q(0.74, 0.36, 0.05, -1.3, 1.67, z, F.rot, { rund: 0.02 }); });
  B.q(0.2, 0.4, 2.7, -2.55, 0.85, 0, F.rot, { rund: 0.03 }); puffer(B, -2.8, 1.1);
  B.k(0.36, 2.3, 4.25, 0, 0xf2f2f2, { seg: 14 });   // kleines Dampfwölkchen (hohe Wolken machen sie kippelig)
}
typ('dampflok', { form: 'box', laut: 'metall', wert: 2, ganz: true, farben: [0x2e7d32, 0x1565c0, 0x263238, 0x6a1b9a], bau: function (B) { dampflok(B); } });
typ('riesenlok', { form: 'box', laut: 'riesig', wert: 3, passt: 0.8, boss: 'la locomotora gigante', farben: [0x1565c0], bau: riesenlok });
/* Güterwagen: gleicher Unterbau, verschiedene Aufbauten */
function wagenUnten(B, lang) {
  B.q(lang, 0.3, 2.2, 0, 0.75, 0, 0x37474f, { rund: 0.04 });
  [-1, 1].forEach(function (s) {
    var x = s * (lang / 2 - 1.3);
    B.q(2.2, 0.4, 1.9, x, 0.35, 0, DUNKEL, { rund: 0.05 });
    radsatz(B, x - 0.6, 0.42, 1.0); radsatz(B, x + 0.6, 0.42, 1.0);
    puffer(B, s * (lang / 2 + 0.15), 0.9);
  });
}
typ('gueterwagen', { form: 'box', laut: 'holz', wert: 2, farben: [0x8d3a2b, 0x5d4037, 0x1565c0, 0x2e7d32], bau: function (B) {
  wagenUnten(B, 6.4);
  B.q(6.4, 2.5, 2.6, 0, 1.05, 0, W, { rund: 0.05 });
  for (var x = -2.8; x <= 2.81; x += 0.7) if (Math.abs(x) > 1.0) B.q(0.07, 2.5, 2.64, x, 1.05, 0, 0x3e2723, { rund: 0.01 });
  B.q(1.8, 2.2, 2.66, 0, 1.15, 0, F.hellgrau, { rund: 0.03 }); B.q(0.06, 1.9, 2.7, 0, 1.3, 0, F.dunkelgrau, { rund: 0.01 });
  B.q(6.5, 0.18, 2.7, 0, 3.55, 0, F.hellgrau, { rund: 0.08 });
  B.q(0.9, 0.45, 2.65, -2.3, 2.6, 0, F.weiss, { rund: 0.02 });
} });
typ('kesselwagen', { form: 'box', laut: 'metall', wert: 2, farben: [0xeceff1, 0xfdd835, 0x37474f, 0x1e88e5], bau: function (B) {
  wagenUnten(B, 6.4);
  B.q(6.4, 0.1, 2.4, 0, 1.05, 0, 0x37474f, { rund: 0.02 });
  B.z(1.2, 1.2, 5.6, 0, 2.3 - 2.8, 0, W, { rz: PI / 2, seg: 24 });
  [-2.8, 2.8].forEach(function (x) { B.k(1.2, x, 2.3, 0, W, { sx: 0.3, seg: 20 }); });
  B.z(1.215, 1.215, 0.55, 0, 2.3 - 0.275, 0, F.orange, { rz: PI / 2, seg: 24 });
  B.z(0.45, 0.45, 0.4, 0, 3.4, 0, W, { seg: 14 }); B.z(0.5, 0.5, 0.08, 0, 3.8, 0, F.dunkelgrau, { seg: 14 });
  stange(B, [0.8, 1.15, 1.3], [0.8, 3.3, 1.3], 0.035, F.dunkelgrau); stange(B, [1.2, 1.15, 1.3], [1.2, 3.3, 1.3], 0.035, F.dunkelgrau);
} });
typ('holzwagen', { form: 'box', laut: 'holz', wert: 2, bau: function (B) {
  wagenUnten(B, 6.4);
  B.q(6.4, 0.15, 2.5, 0, 1.05, 0, F.dunkelholz, { rund: 0.02 });
  [-2.8, -0.9, 0.9, 2.8].forEach(function (x) { [-1.18, 1.18].forEach(function (z) { B.q(0.12, 1.5, 0.12, x, 1.2, z, 0x37474f, { rund: 0.02 }); }); });
  [[-0.78, 1.58], [0, 1.58], [0.78, 1.58], [-0.39, 2.24], [0.39, 2.24]].forEach(function (p) {
    B.z(0.38, 0.38, 6.0, 0, p[1] - 3.0, p[0], 0x8d6e63, { rz: PI / 2, seg: 12, rau: 0.95 });
    [-3.01, 3.01].forEach(function (x) { B.z(0.31, 0.31, 0.03, x, p[1] - 0.015, p[0], 0xe0c097, { rz: PI / 2, seg: 12 }); });
  });
} });
typ('prellbock', { form: 'box', laut: 'metall', bau: function (B) {
  [-0.72, 0.72].forEach(function (z) { stange(B, [-0.9, 0.05, z], [0.05, 1.0, z], 0.07, F.rot); B.q(0.18, 1.05, 0.18, 0.05, 0, z, F.rot, { rund: 0.02 }); });
  B.q(0.35, 0.5, 2.4, 0.15, 0.8, 0, F.rot, { rund: 0.03 });
  [-0.9, -0.3, 0.3, 0.9].forEach(function (z) { B.q(0.36, 0.5, 0.28, 0.15, 0.8, z, F.weiss, { rund: 0.01 }); });
  puffer(B, 0.47, 1.05);
  B.z(0.04, 0.04, 0.5, 0.1, 1.3, 0, F.dunkelgrau, { seg: 6 }); B.k(0.11, 0.1, 1.85, 0, F.rot, { leucht: 1 });
} });
typ('signal', { form: 'zyl', laut: 'metall', bau: function (B) {
  B.z(0.1, 0.13, 4.2, 0, 0, 0, F.hellgrau, { seg: 8 });
  B.q(0.42, 0.5, 0.05, 0, 1.3, 0.13, F.weiss, { rund: 0.01 }); B.q(0.42, 0.12, 0.06, 0, 1.49, 0.13, F.rot, { rund: 0 });
  B.q(0.75, 1.5, 0.45, 0, 4.0, 0, 0x1a1a1a, { rund: 0.12 });
  B.k(0.16, 0, 5.05, 0.21, 0x43d047, { sz: 0.45, leucht: 1, rau: 0.1 }); B.k(0.16, 0, 4.5, 0.21, 0x5a1a1a, { sz: 0.45, rau: 0.2 });
  B.q(0.85, 0.08, 0.55, 0, 5.5, 0, 0x1a1a1a, { rund: 0.02 });
} });
typ('bahnhofsuhr', { form: 'zyl', laut: 'metall', bau: function (B) {
  B.z(0.08, 0.1, 3.0, 0, 0, 0, F.dunkelgrau, { seg: 8 });
  B.z(0.6, 0.6, 0.22, 0, 3.4 - 0.11, 0, F.weiss, { rx: PI / 2, seg: 28 });
  B.t(0.6, 0.06, 0, 3.4, 0, F.dunkelgrau, { segR: 28 });
  [-1, 1].forEach(function (s) {
    var z = s * 0.125;
    B.q(0.06, 0.45, 0.02, 0, 3.4, z, 0x111111, { rund: 0 }); B.q(0.32, 0.07, 0.02, 0.14, 3.365, z, 0x111111, { rund: 0 });
    B.k(0.06, 0, 3.4, s * 0.135, F.rot, { sz: 0.4 });
    [[0, 0.5], [0.5, 0], [0, -0.5], [-0.5, 0]].forEach(function (p) { B.q(p[0] ? 0.1 : 0.04, p[0] ? 0.04 : 0.1, 0.02, p[0], 3.38 + p[1], z, 0x111111, { rund: 0 }); });
  });
} });
typ('fahrkartenautomat', { form: 'box', laut: 'metall', bau: function (B) {
  B.q(0.9, 1.8, 0.6, 0, 0, 0, F.rot, { rund: 0.06 });
  B.q(0.92, 0.28, 0.62, 0, 1.75, 0, F.weiss, { rund: 0.04 });
  B.q(0.55, 0.4, 0.02, 0, 1.15, 0.305, 0x3d8bfd, { leucht: 1, rund: 0 });
  B.q(0.3, 0.25, 0.02, 0.17, 0.75, 0.305, F.hellgrau, { rund: 0 }); B.q(0.3, 0.05, 0.03, -0.15, 0.55, 0.31, 0x111111, { rund: 0 });
  B.q(0.25, 0.14, 0.02, 0, 1.82, 0.315, F.gelb, { rund: 0 });
} });
typ('koffer', { form: 'box', laut: 'weich', farben: BUNT, bau: function (B) {
  B.q(0.5, 0.65, 0.24, 0, 0.06, 0, W, { rund: 0.06 });
  [-0.12, 0, 0.12].forEach(function (x) { B.q(0.025, 0.58, 0.25, x, 0.095, 0, 0x000000, { rund: 0.01, rau: 0.4 }); });
  [-0.19, 0.19].forEach(function (x) { [-0.08, 0.08].forEach(function (z) { B.k(0.04, x, 0.04, z, RAD, { seg: 8 }); }); });
  stange(B, [-0.1, 0.7, 0], [-0.1, 0.92, 0], 0.015, F.dunkelgrau); stange(B, [0.1, 0.7, 0], [0.1, 0.92, 0], 0.015, F.dunkelgrau);
  B.q(0.26, 0.04, 0.05, 0, 0.92, 0, F.dunkelgrau, { rund: 0.015 });
  B.k(0.06, 0.1, 0.45, 0.122, F.gelb, { sz: 0.2, seg: 8 });
} });
typ('gepaeckwagen', { form: 'box', laut: 'metall', bau: function (B) {
  B.q(1.6, 0.08, 0.8, 0, 0.25, 0, F.metall, { rund: 0.01 });
  [[-0.6, -0.42], [-0.6, 0.42], [0.6, -0.42], [0.6, 0.42]].forEach(function (p) { B.z(0.14, 0.14, 0.08, p[0], 0.14 - 0.04, p[1], RAD, { rx: PI / 2, seg: 10 }); });
  [-0.35, 0.35].forEach(function (z) { stange(B, [-0.78, 0.33, z], [-0.9, 1.0, z], 0.025, F.metall); stange(B, [0.78, 0.33, z], [0.78, 0.7, z], 0.02, F.metall); });
  B.z(0.03, 0.03, 0.8, -0.9, 1.0 - 0.4, 0, F.rot, { rx: PI / 2, seg: 8 });
  B.q(0.6, 0.4, 0.6, -0.25, 0.33, 0, 0x1e88e5, { rund: 0.05 }); B.q(0.55, 0.35, 0.55, 0.4, 0.33, 0.04, F.rot, { rund: 0.05 });
  B.q(0.45, 0.3, 0.5, -0.15, 0.73, -0.02, F.gelb, { rund: 0.05 }); B.k(0.2, 0.42, 0.85, 0, 0x43a047, { sx: 1.6, seg: 12 });
} });
typ('brezel', { form: 'box', laut: 'weich', bau: function (B) {
  var p = [[-0.22, 0.05, 0.05], [-0.08, 0.07, -0.08], [0.06, 0.09, -0.2], [0.16, 0.06, -0.27], [0.26, 0.05, -0.22], [0.3, 0.05, -0.05], [0.26, 0.05, 0.12], [0.12, 0.05, 0.22], [0, 0.05, 0.24],
    [-0.12, 0.05, 0.22], [-0.26, 0.05, 0.12], [-0.3, 0.05, -0.05], [-0.26, 0.05, -0.22], [-0.16, 0.05, -0.27], [-0.06, 0.05, -0.2], [0.08, 0.05, -0.08], [0.22, 0.05, 0.05]];
  B.r(p, 0.05, 0xa0522d, { seg: 56, rad: 8, rau: 0.7 });
  [[0.25, -0.12], [-0.27, 0.04], [0.02, 0.24], [-0.2, -0.24], [0.2, 0.16], [-0.16, 0.18]].forEach(function (s) { B.k(0.014, s[0], 0.1, s[1], F.weiss, { seg: 6 }); });
} });
typ('zeitung', { form: 'box', laut: 'weich', bau: function (B) {
  B.q(0.42, 0.04, 0.3, 0, 0, 0, 0xf5f5f0, { rund: 0.01 });
  B.q(0.38, 0.006, 0.06, 0, 0.04, -0.1, 0x222222, { rund: 0 });
  [-0.04, 0.0, 0.04, 0.08, 0.11].forEach(function (z) { B.q(0.17, 0.005, 0.015, -0.1, 0.04, z, 0x9e9e9e, { rund: 0 }); });
  B.q(0.15, 0.006, 0.13, 0.1, 0.04, 0.04, 0x90caf9, { rund: 0 });
} });
typ('stellwerk', { form: 'box', laut: 'stein', wert: 2, bau: function (B) {
  B.q(4.2, 2.6, 3.2, 0, 0, 0, F.ziegel, { rund: 0.05 });
  B.q(0.9, 1.9, 0.06, -1.2, 0, 1.6, F.dunkelholz, { rund: 0.02 });
  B.q(1.8, 0.4, 0.06, 0.7, 1.9, 1.61, F.weiss, { rund: 0.01 }); B.q(1.4, 0.12, 0.07, 0.7, 2.04, 1.61, 0x333333, { rund: 0 });
  B.q(4.5, 1.6, 3.5, 0, 2.6, 0, F.glas, { rund: 0.02 });
  [-2.2, -1.1, 0, 1.1, 2.2].forEach(function (x) { [-1.76, 1.76].forEach(function (z) { B.q(0.1, 1.6, 0.06, x, 2.6, z, F.weiss, { rund: 0 }); }); });
  [-1.1, 0, 1.1].forEach(function (z) { [-2.26, 2.26].forEach(function (x) { B.q(0.06, 1.6, 0.1, x, 2.6, z, F.weiss, { rund: 0 }); }); });
  B.q(4.6, 0.2, 3.6, 0, 4.2, 0, F.weiss, { rund: 0.03 });
  B.d(4.9, 1.2, 3.9, 0, 4.4, 0, F.dach);
} });
typ('wasserturm', { form: 'zyl', laut: 'stein', wert: 2, bau: function (B) {
  B.z(1.5, 1.7, 4.5, 0, 0, 0, F.ziegel, { seg: 16 });
  B.q(0.8, 1.7, 0.1, 0, 0, 1.68, F.dunkelholz, { rund: 0.02 });
  B.z(2.4, 2.4, 2.2, 0, 4.5, 0, F.dunkelholz, { seg: 20, rau: 0.85 });
  [4.8, 5.6, 6.4].forEach(function (y) { B.t(2.42, 0.05, 0, y, 0, F.dunkelgrau, { rx: PI / 2, segR: 28 }); });
  B.z(0.25, 2.7, 1.4, 0, 6.7, 0, F.dach, { seg: 20 });
  stange(B, [2.3, 5.2, 0], [3.4, 4.3, 0], 0.16, F.dunkelgrau); stange(B, [3.4, 4.3, 0], [3.5, 3.3, 0], 0.14, F.dunkelgrau);
} });
typ('bahnhofsgebaeude', { form: 'box', laut: 'stein', wert: 2, bau: function (B) {
  B.q(16, 6, 8, 0, 0, 0, F.creme, { rund: 0.08 });
  B.d(16.6, 2.6, 8.6, 0, 6, 0, F.dach);
  [-1, 1].forEach(function (s) {
    B.q(4, 4.5, 7, s * 10, 0, 0, F.creme, { rund: 0.06 }); B.d(4.4, 1.8, 7.5, s * 10, 4.5, 0, F.dach);
    [-1, 1].forEach(function (zs) {
      [-6.2, -4.1, -2.0, 2.0, 4.1, 6.2].forEach(function (x) { B.q(1.3, 2.4, 0.06, x, 1.0, zs * 4.0, SCH, { rund: 0, rau: 0.1, met: 0.4 }); B.z(0.65, 0.65, 0.06, x, 3.4 - 0.03, zs * 4.0, SCH, { rx: PI / 2, seg: 16, rau: 0.1, met: 0.4 }); });
      B.q(1.4, 2.0, 0.06, s * 10, 0.8, zs * 3.5, SCH, { rund: 0, rau: 0.1, met: 0.4 });
    });
  });
  [-1, 1].forEach(function (zs) {
    B.q(2.4, 3.4, 0.08, 0, 0, zs * 4.02, F.dunkelholz, { rund: 0 }); B.z(1.2, 1.2, 0.08, 0, 3.4 - 0.04, zs * 4.02, F.dunkelholz, { rx: PI / 2, seg: 20 });
    B.q(5, 0.8, 0.12, 0, 4.85, zs * 4.06, 0x1565c0, { rund: 0.03 }); B.q(4.2, 0.22, 0.13, 0, 5.14, zs * 4.06, F.weiss, { rund: 0 });
  });
  B.q(3.4, 4.0, 3.4, 0, 6, 0, F.creme, { rund: 0.05 }); B.p(4.0, 2.4, 4.0, 0, 10, 0, F.dach);   // Uhrturm
  [-1, 1].forEach(function (zs) {
    B.z(0.95, 0.95, 0.1, 0, 8.75 - 0.05, zs * 1.72, F.weiss, { rx: PI / 2, seg: 24 }); B.t(0.95, 0.08, 0, 8.75, zs * 1.74, F.gold, { segR: 24 });
    B.q(0.08, 0.7, 0.04, 0, 8.75, zs * 1.79, 0x111111, { rund: 0 }); B.q(0.5, 0.08, 0.04, 0.25, 8.71, zs * 1.79, 0x111111, { rund: 0 });
  });
} });

/* =====================================================================
   🎡 RUMMELPLATZ: Riesenrad, Kettenkarussell, Autoscooter, Buden, Naschzeug
   ===================================================================== */
var BIRNE = 0xffe082;
function torte(r, a0, a1) { var s = new T.Shape(); s.moveTo(0, 0); s.absarc(0, 0, r, a0, a1, false); s.lineTo(0, 0); return s; }
/* 👑 Riesenrad: Rad in der x-y-Ebene, breite A-Böcke (damit es nicht zu schmal ist), 8 bunte Gondeln, Lichter */
typ('riesenrad', { form: 'box', laut: 'riesig', wert: 3, passt: 0.85, boss: 'la noria', bau: function (B) {
  var R = 4, H = 5.35, zr = 0.55;
  B.q(6.6, 0.3, 4.6, 0, 0, 0, 0x5d4037, { rund: 0.06 }); B.q(6.2, 0.06, 4.2, 0, 0.3, 0, 0xb71c1c, { rund: 0.02 });
  for (var b = 0; b < 14; b++) { var bx = -3.1 + b * (6.2 / 13); B.k(0.07, bx, 0.33, 2.26, BIRNE, { leucht: 1, seg: 6, ringe: 4, roh: true }); B.k(0.07, bx, 0.33, -2.26, BIRNE, { leucht: 1, seg: 6, ringe: 4, roh: true }); }
  [-1, 1].forEach(function (zs) {
    stange(B, [0, H, zs * 0.8], [-2.7, 0.3, zs * 2.0], 0.13, F.weiss); stange(B, [0, H, zs * 0.8], [2.7, 0.3, zs * 2.0], 0.13, F.weiss);
    stange(B, [-1.36, 2.8, zs * 1.41], [1.36, 2.8, zs * 1.41], 0.07, F.weiss);
    B.z(0.62, 0.62, 0.06, 0, H - 0.03, zs * 0.83, 0xe53935, { rx: PI / 2, seg: 20 });
    B.e(stern(5, 0.45, 0.19), 0.08, 0, H, zs * 0.88, F.gold, { leucht: 1, met: 0.5, rau: 0.25 });
  });
  B.z(0.5, 0.5, 1.6, 0, H - 0.8, 0, F.gold, { rx: PI / 2, seg: 16, met: 0.5, rau: 0.3 });
  [-zr, zr].forEach(function (z) {
    B.t(R, 0.1, 0, H, z, 0xe53935, { segR: 48 }); B.t(1.5, 0.07, 0, H, z, F.gold, { segR: 24 });
    for (var i = 0; i < 16; i++) { var a = i * PI / 8; B.z(0.04, 0.04, R, Math.cos(a) * R / 2, H + Math.sin(a) * R / 2 - R / 2, z, F.weiss, { rz: a - PI / 2, seg: 5 }); }
    for (var j = 0; j < 24; j++) { var c = j * PI / 12; B.k(0.09, Math.cos(c) * R, H + Math.sin(c) * R, z + (z > 0 ? 0.11 : -0.11), BIRNE, { leucht: 1, seg: 6, ringe: 4, roh: true }); }
  });
  var GF = [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047, 0xff7043, 0x8e24aa, 0x00acc1, 0xec407a];
  for (var g = 0; g < 8; g++) {
    var ag = g * PI / 4 + PI / 8, px = Math.cos(ag) * R, py = H + Math.sin(ag) * R, f = GF[g];
    B.z(0.05, 0.05, 2 * zr + 0.1, px, py - zr - 0.05, 0, F.gold, { rx: PI / 2, seg: 6 });
    B.z(0.03, 0.03, 0.32, px, py - 0.32, 0, F.dunkelgrau, { seg: 5 });
    B.q(0.95, 0.42, 0.78, px, py - 1.25, 0, f, { rund: 0.12 });
    [[-0.42, -0.33], [-0.42, 0.33], [0.42, -0.33], [0.42, 0.33]].forEach(function (p) { B.q(0.05, 0.42, 0.05, px + p[0], py - 0.84, p[1], F.weiss, { rund: 0 }); });
    B.q(1.05, 0.05, 0.88, px, py - 0.45, 0, F.weiss, { rund: 0 }); B.d(1.05, 0.26, 0.88, px, py - 0.4, 0, f);
  }
  B.q(0.8, 1.1, 0.7, 0, 0.3, 1.8, F.gelb, { rund: 0.06 }); B.q(0.5, 0.35, 0.04, 0, 0.75, 2.16, 0x37474f, { rund: 0 }); B.p(1.0, 0.5, 0.9, 0, 1.4, 1.8, F.rot);   // Kassenhäuschen
} });
/* Kettenkarussell: Mast, Schirmdach, 12 Sitze an Ketten (schwingen leicht nach außen) */
typ('kettenkarussell', { form: 'zyl', laut: 'metall', wert: 2, farben: [0x1e88e5, 0xe53935, 0x8e24aa, 0x43a047], bau: function (B) {
  B.z(2.0, 2.2, 0.35, 0, 0, 0, F.holz, { seg: 20 }); B.z(1.0, 1.1, 0.25, 0, 0.35, 0, W, { seg: 16 });
  B.z(0.28, 0.36, 4.6, 0, 0.6, 0, F.gold, { seg: 12, met: 0.5, rau: 0.3 });
  for (var j = 0; j < 16; j++) B.k(2.9, 0, 5.1, 0, j % 2 ? F.weiss : W, { sy: 0.38, thL: PI / 2, phi0: j * PI / 8, phiL: PI / 8 });
  B.t(2.9, 0.1, 0, 5.1, 0, F.gold, { rx: PI / 2, segR: 40 });
  B.z(2.88, 2.88, 0.12, 0, 4.98, 0, F.gold, { seg: 24, met: 0.4, rau: 0.35 });   // Unterseite vom Dach – daran hängen die Ketten
  for (var b = 0; b < 16; b++) { var ab = b * PI / 8 + PI / 16; B.k(0.08, Math.cos(ab) * 2.92, 4.98, Math.sin(ab) * 2.92, BIRNE, { leucht: 1, seg: 6, ringe: 4, roh: true }); }
  B.k(0.24, 0, 6.25, 0, F.gold, { seg: 10, met: 0.5 }); B.z(0.025, 0.025, 0.6, 0, 6.3, 0, F.weiss, { seg: 5 }); B.q(0.45, 0.28, 0.03, 0.24, 6.55, 0, F.rot, { rund: 0 });
  var SF = [0xfdd835, 0xe53935, 0x43a047, 0x1e88e5, 0xff7043, 0xec407a];
  for (var i = 0; i < 12; i++) {
    var a = i * PI / 6, ca = Math.cos(a), sa = Math.sin(a), tx = -sa, tz = ca, sx = ca * 3.1, sz = sa * 3.1;
    [-0.17, 0.17].forEach(function (o) { stange(B, [ca * 2.5 + tx * o, 5.0, sa * 2.5 + tz * o], [sx + tx * o, 1.75, sz + tz * o], 0.02, F.metall); });
    B.q(0.44, 0.1, 0.44, sx, 1.62, sz, SF[i % 6], { ry: -a, rund: 0.04 });
    B.q(0.08, 0.42, 0.44, sx + ca * 0.2, 1.62, sz + sa * 0.2, SF[i % 6], { ry: -a, rund: 0.04 });
  }
} });
/* Autoscooter: Gummi-Ring, bunte Wanne, Sitz, Lenkrad, Stange mit Funken-Kopf – schaut nach +x */
typ('autoscooter', { form: 'box', laut: 'metall', farben: BUNT, bau: function (B) {
  B.q(1.95, 0.24, 1.3, 0, 0.04, 0, F.schwarz, { rund: 0.11, rau: 0.9 });
  B.q(1.75, 0.42, 1.12, 0, 0.2, 0, W, { rund: 0.2, rau: 0.3 });
  B.q(0.7, 0.16, 1.0, 0.45, 0.6, 0, W, { rund: 0.08, rau: 0.3 });
  B.q(0.4, 0.55, 0.9, -0.58, 0.55, 0, F.dunkelgrau, { rund: 0.12 }); B.q(0.55, 0.12, 0.85, -0.22, 0.56, 0, F.dunkelgrau, { rund: 0.05 });
  B.z(0.03, 0.03, 0.36, 0.3, 0.84 - 0.18, 0, F.grau, { rz: PI / 2, seg: 5 }); B.t(0.17, 0.03, 0.12, 0.86, 0, F.schwarz, { ry: PI / 2 });
  [-1, 1].forEach(function (zs) {
    B.k(0.08, 0.86, 0.42, zs * 0.38, F.lampe, { sx: 0.5, leucht: 1, rau: 0.1 });
    B.z(0.18, 0.18, 0.03, 0, 0.41 - 0.015, zs * 0.57, F.weiss, { rx: PI / 2, seg: 14 }); B.e(stern(5, 0.12, 0.05), 0.02, 0, 0.41, zs * 0.59, F.rot);
  });
  B.z(0.035, 0.035, 2.1, -0.8, 0.45, 0, F.metall, { seg: 6 }); B.k(0.1, -0.8, 2.6, 0, 0xffeb3b, { leucht: 1, seg: 8 });
  B.q(0.34, 0.22, 0.02, -0.61, 2.15, 0, W, { rund: 0 });
} });
/* Bande ums Autoscooter-Feld (gelb-schwarz gestreift) */
typ('bande', { form: 'box', laut: 'holz', passt: 0.6, bau: function (B) {   // passt: lange dünne Stücke lägen sonst quer über dem Loch
  B.q(4.0, 0.5, 0.3, 0, 0.12, 0, 0xffc107, { rund: 0.08 });
  for (var i = 0; i < 5; i++) B.q(0.3, 0.52, 0.32, -1.6 + i * 0.8, 0.11, 0, F.schwarz, { rund: 0.02 });
  [-1.8, 1.8].forEach(function (x) { B.q(0.14, 0.14, 0.22, x, 0, 0, F.dunkelgrau, { rund: 0.02 }); });
} });
/* Bude: Theke in Buden-Farbe, gestreiftes Dach, Wimpel, Lichter – innen je nach Art Preise, Lose, Dosen, Süßes */
function bude(B) {
  B.q(3.2, 1.0, 1.4, 0, 0, 0.1, W, { rund: 0.06 }); B.q(3.3, 0.08, 1.5, 0, 1.0, 0.12, F.weiss, { rund: 0.02 });
  B.q(3.2, 2.9, 0.12, 0, 0, -0.7, F.creme, { rund: 0.03 });
  [-1.55, 1.55].forEach(function (x) { B.q(0.12, 1.75, 0.12, x, 1.08, 0.75, F.weiss, { rund: 0.02 }); B.q(0.12, 1.9, 1.3, x, 1.0, 0.05, W, { rund: 0.03 }); });
  for (var i = 0; i < 7; i++) B.q(0.5, 0.07, 2.0, -1.5 + i * 0.5, 2.8, 0.15, i % 2 ? F.weiss : W, { rx: 0.15, rund: 0.02 });
  for (var j = 0; j < 7; j++) B.p(0.42, 0.3, 0.04, -1.5 + j * 0.5, 2.38, 1.13, j % 2 ? W : F.gelb, { rz: PI });
  for (var k = 0; k < 8; k++) B.k(0.06, -1.6 + k * 0.457, 2.72, 1.16, BIRNE, { leucht: 1, seg: 6, ringe: 4, roh: true });
  B.q(2.2, 0.55, 0.1, 0, 3.0, -0.62, F.gelb, { rund: 0.05 });
  [-0.7, 0, 0.7].forEach(function (x, n) { B.e(stern(5, n === 1 ? 0.24 : 0.19, n === 1 ? 0.1 : 0.08), 0.06, x, 3.27, -0.54, n === 1 ? F.blau : F.rot); });
}
var BUDE = [0xe53935, 0x1e88e5, 0x43a047, 0x8e24aa, 0xff7043, 0x00acc1];
typ('rummelbude', { form: 'box', laut: 'holz', wert: 2, farben: BUDE, bau: function (B) {   // Süßes: Lebkuchenherzen an der Wand, Liebesäpfel + Lollis auf der Theke
  bude(B);
  [[-1.0, 2.25, 0xe53935], [0, 2.35, 0xec407a], [1.0, 2.25, 0x8d5a2b], [-0.5, 1.6, 0x8d5a2b], [0.5, 1.6, 0xe53935]].forEach(function (h) { B.e(herz(0.5), 0.06, h[0], h[1], -0.6, h[2], { fase: 0.015 }); B.e(herz(0.36), 0.02, h[0], h[1] + 0.02, -0.56, F.weiss); });
  for (var i = 0; i < 5; i++) { var x = -1.2 + i * 0.6; B.k(0.13, x, 1.22, 0.45, 0xd50000, { rau: 0.12 }); B.z(0.015, 0.015, 0.25, x, 1.33, 0.45, F.hellholz, { seg: 5 }); }
  for (var j = 0; j < 4; j++) { var lx = -0.9 + j * 0.6; B.z(0.015, 0.015, 0.45, lx, 1.08, 0.85, F.weiss, { seg: 5 }); B.z(0.15, 0.15, 0.04, lx, 1.53 - 0.02, 0.85, [0xec407a, 0x1e88e5, 0xfdd835, 0x43a047][j], { rx: PI / 2, seg: 14 }); }
} });
typ('losbude', { form: 'box', laut: 'holz', wert: 2, farben: BUDE, bau: function (B) {   // Lose-Trommel + Preise im Regal
  bude(B);
  B.z(0.35, 0.35, 0.8, 0, 1.43 - 0.4, 0.3, F.glas, { rz: PI / 2, seg: 14 });
  [-0.45, 0.45].forEach(function (x) { B.q(0.08, 0.35, 0.3, x, 1.08, 0.3, F.gold, { rund: 0.02 }); });
  for (var l = 0; l < 10; l++) B.q(0.13, 0.03, 0.07, (l < 5 ? -1.25 : 0.65) + (l % 5) * 0.14, 1.08, 0.6 + (l % 3) * 0.09, BUNT[l % 8], { rund: 0, ry: l * 0.7 });   // Lose auf der Theke
  [1.45, 2.05].forEach(function (y, r) {
    B.q(3.0, 0.06, 0.35, 0, y, -0.5, F.hellholz, { rund: 0.02 });
    for (var i = 0; i < 6; i++) { var x = -1.25 + i * 0.5, f = BUNT[(i + r * 3) % 8]; if ((i + r) % 2) B.k(0.17, x, y + 0.23, -0.5, f, { rau: 0.3 }); else B.e(stern(5, 0.2, 0.09), 0.08, x, y + 0.26, -0.5, f); }
  });
} });
typ('dosenwerfen', { form: 'box', laut: 'holz', wert: 2, farben: BUDE, bau: function (B) {   // Dosen-Pyramide + Bälle zum Werfen
  bude(B);
  B.q(1.4, 0.4, 0.5, 0, 1.08, -0.35, F.hellholz, { rund: 0.03 });
  var DF = [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047];
  [[3, 0], [2, 1], [1, 2]].forEach(function (r) { for (var i = 0; i < r[0]; i++) { var x = (i - (r[0] - 1) / 2) * 0.26, y = 1.48 + r[1] * 0.27; B.z(0.115, 0.115, 0.26, x, y, -0.35, F.metall, { seg: 12 }); B.z(0.118, 0.118, 0.12, x, y + 0.07, -0.35, DF[(i + r[1]) % 4], { seg: 12 }); } });
  B.z(0.3, 0.25, 0.22, 1.0, 1.08, 0.45, F.hellholz, { seg: 12 });
  [[0.92, 0.4], [1.08, 0.5], [1.0, 0.36]].forEach(function (p, i) { B.k(0.1, p[0], 1.36 + i * 0.05, p[1], [F.rot, F.blau, F.gelb][i], { rau: 0.4 }); });
} });
typ('zuckerbude', { form: 'box', laut: 'holz', wert: 2, farben: BUDE, bau: function (B) {   // Zuckerwatte: bunte Wolken am Stiel + Zuckerwatte-Maschine
  bude(B);
  [[-1.0, 0xf8bbd0], [-0.35, 0xe1bee7], [0.95, 0xb3e5fc]].forEach(function (w) {
    B.z(0.02, 0.02, 0.55, w[0], 1.08, 0.5, F.weiss, { seg: 5 });
    B.k(0.27, w[0], 1.8, 0.5, w[1], { rau: 0.95 }); B.k(0.19, w[0] + 0.16, 1.93, 0.46, w[1], { rau: 0.95 }); B.k(0.19, w[0] - 0.15, 1.9, 0.56, w[1], { rau: 0.95 });
  });
  B.z(0.42, 0.28, 0.32, 0.35, 1.08, -0.3, F.metall, { seg: 18, met: 0.6, rau: 0.3 });
  B.k(0.36, 0.35, 1.46, -0.3, 0xf8bbd0, { sy: 0.55, rau: 0.95 });
  [[-1.0, 2.25], [0, 2.4], [1.0, 2.25]].forEach(function (p, i) { B.k(0.3, p[0], p[1], -0.58, [0xf8bbd0, 0xe1bee7, 0xb3e5fc][i], { sz: 0.35, rau: 0.95 }); });
} });
/* Eingangs-Tor: zwei rot-weiße Säulen, Bogen voller Glühbirnen, Schild mit Sternen (erst ganz zum Schluss schluckbar) */
typ('rummeltor', { form: 'box', laut: 'holz', wert: 3, ganz: true, bau: function (B) {
  var R = 4.6, H = 4.8;
  [-R, R].forEach(function (x) {
    B.q(1.0, 0.3, 1.0, x, 0, 0, F.dunkelgrau, { rund: 0.06 });
    for (var i = 0; i < 6; i++) B.q(0.72, 0.75, 0.72, x, 0.3 + i * 0.75, 0, i % 2 ? F.weiss : 0xe53935, { rund: 0.04 });
    B.q(0.9, 0.12, 0.9, x, H, 0, F.gold, { rund: 0.04 });
  });
  B.t(R, 0.26, 0, H, 0, 0xfdd835, { bogen: PI, segR: 40 });
  B.t(R - 0.42, 0.1, 0, H, 0, 0xe53935, { bogen: PI, segR: 40 });
  for (var j = 0; j <= 16; j++) { var a = j / 16 * PI; [-0.27, 0.27].forEach(function (zz) { B.k(0.1, Math.cos(a) * R, H + Math.sin(a) * R, zz, BIRNE, { leucht: 1, seg: 6, ringe: 4, roh: true }); }); }
  B.q(4.4, 1.3, 0.22, 0, H + 2.15, 0, 0x8e24aa, { rund: 0.12 });
  B.q(4.6, 0.1, 0.26, 0, H + 2.15, 0, F.gold, { rund: 0.03 }); B.q(4.6, 0.1, 0.26, 0, H + 3.35, 0, F.gold, { rund: 0.03 });
  [-1.4, 0, 1.4].forEach(function (x, n) { [-1, 1].forEach(function (zs) { B.e(stern(5, n === 1 ? 0.46 : 0.34, n === 1 ? 0.19 : 0.14), 0.06, x, H + 2.8, zs * 0.13, n === 1 ? F.gold : [0x4fc3f7, 0xff8a80][n / 2 | 0], { leucht: n === 1 ? 1 : 0 }); }); });
  stange(B, [-1.6, H + 3.45, 0], [-0.9, H + 4.28, 0], 0.05, F.gold); stange(B, [1.6, H + 3.45, 0], [0.9, H + 4.28, 0], 0.05, F.gold);
} });
/* Glücksrad-Stand: buntes Rad mit Zeiger, davor die Theke */
typ('gluecksradstand', { form: 'box', laut: 'holz', wert: 2, bau: function (B) {
  B.q(2.4, 0.9, 0.9, 0, 0, 0.45, 0x8e24aa, { rund: 0.06 }); B.q(2.5, 0.07, 1.0, 0, 0.9, 0.45, F.gold, { rund: 0.02 });
  for (var p = 0; p < 6; p++) B.k(0.11, -0.95 + p * 0.38, 1.08, 0.55, BUNT[p], { rau: 0.35 });
  var H = 2.6, r = 1.15, zz = -0.2;
  B.q(0.25, H, 0.18, 0, 0, -0.38, F.dunkelholz, { rund: 0.03 }); B.q(1.0, 0.12, 0.6, 0, 0, -0.38, F.dunkelholz, { rund: 0.03 });
  for (var i = 0; i < 12; i++) B.e(torte(r, i * PI / 6, (i + 1) * PI / 6), 0.1, 0, H, zz, i % 2 ? F.weiss : BUNT[(i / 2) % 8 | 0]);
  B.t(r, 0.07, 0, H, zz, F.gold, { segR: 36 });
  for (var j = 0; j < 12; j++) { var a = j * PI / 6; B.k(0.06, Math.cos(a) * r, H + Math.sin(a) * r, zz + 0.08, BIRNE, { leucht: 1, seg: 6, ringe: 4, roh: true }); }
  B.k(0.16, 0, H, zz + 0.06, F.gold, { seg: 10 });
  stange(B, [0, H, -0.38], [0, H + r + 0.3, -0.38], 0.05, F.dunkelholz); stange(B, [0, H + r + 0.3, -0.38], [0, H + r + 0.3, zz + 0.1], 0.05, F.dunkelholz);
  B.p(0.3, 0.45, 0.08, 0, H + r - 0.15, zz + 0.1, F.rot, { rz: PI });
} });
/* Popcorn-Wagen: zwei Räder, Glas-Kasten voller Popcorn, gestreiftes Dach */
typ('popcornwagen', { form: 'box', laut: 'metall', wert: 2, farben: [0xe53935, 0x1e88e5], bau: function (B) {
  rad(B, -0.3, 0.6, 0.38, 0.1, F.gold); rad(B, -0.3, -0.6, 0.38, 0.1, F.gold);
  B.q(0.08, 0.5, 0.08, 0.7, 0, 0, F.dunkelgrau, { rund: 0 });
  B.q(1.6, 0.8, 1.0, 0, 0.45, 0, W, { rund: 0.08 });
  for (var s = 0; s < 5; s++) B.q(0.12, 0.8, 1.02, -0.6 + s * 0.3, 0.45, 0, F.weiss, { rund: 0.02 });
  B.q(1.5, 0.06, 0.9, 0, 1.25, 0, F.gold, { rund: 0.02 });
  [[-0.7, -0.4], [-0.7, 0.4], [0.7, -0.4], [0.7, 0.4]].forEach(function (p) { B.q(0.05, 0.85, 0.05, p[0], 1.31, p[1], F.gold, { rund: 0 }); });
  var PC = [0xfff8e1, 0xffecb3, 0xffffff, 0xffe082];
  for (var i = 0; i < 46; i++) { var u = (i * 0.618) % 1, v = (i * 0.414 + 0.3) % 1, hh = (i % 7) / 7; B.k(0.085, -0.6 + u * 1.2, 1.38 + hh * (0.45 - Math.abs(u - 0.5) * 0.4), -0.32 + v * 0.64, PC[i % 4], { seg: 6, rau: 0.9 }); }
  for (var j = 0; j < 5; j++) B.q(0.33, 0.06, 1.1, -0.66 + j * 0.33, 2.16, 0, j % 2 ? F.weiss : W, { rund: 0.02 });
  B.p(1.7, 0.35, 1.1, 0, 2.22, 0, W);
  stange(B, [-0.8, 0.9, 0.4], [-1.15, 1.0, 0.4], 0.035, F.dunkelgrau); stange(B, [-0.8, 0.9, -0.4], [-1.15, 1.0, -0.4], 0.035, F.dunkelgrau); stange(B, [-1.15, 1.0, -0.4], [-1.15, 1.0, 0.4], 0.04, F.dunkelgrau);
} });
/* Wohnwagen der Schausteller: rund, Zierstreifen, Fenster, kleines Vordach */
typ('wohnwagen', { form: 'box', laut: 'metall', wert: 2, farben: [0xfff3d6, 0xe3f2fd, 0xfce4ec, 0xe8f5e9], bau: function (B) {
  B.q(4.4, 2.0, 2.0, 0, 0.5, 0, W, { rund: 0.32 });
  B.q(4.42, 0.25, 2.02, 0, 1.05, 0, 0xe53935, { rund: 0.06 });
  [-1, 1].forEach(function (zs) { [-1.3, 0.1].forEach(function (x) { B.q(0.95, 0.6, 0.04, x, 1.45, zs * 1.0, 0x90caf9, { rund: 0.05, rau: 0.1 }); B.q(1.05, 0.08, 0.05, x, 2.08, zs * 1.0, F.weiss, { rund: 0 }); }); });
  B.q(0.7, 1.55, 0.05, 1.35, 0.52, 1.0, F.weiss, { rund: 0.04 }); B.k(0.05, 1.08, 1.25, 1.04, F.gold);
  B.q(0.6, 0.15, 0.6, -0.8, 2.5, 0, F.weiss, { rund: 0.04 });
  rad(B, -0.2, 1.02, 0.36, 0.2); rad(B, -0.2, -1.02, 0.36, 0.2);
  stange(B, [2.15, 0.55, 0.55], [3.0, 0.42, 0], 0.05, F.dunkelgrau); stange(B, [2.15, 0.55, -0.55], [3.0, 0.42, 0], 0.05, F.dunkelgrau); B.k(0.09, 3.02, 0.42, 0, F.schwarz);
  for (var i = 0; i < 5; i++) B.q(0.33, 0.05, 0.85, 0.7 + i * 0.33, 2.3, 1.42, i % 2 ? F.weiss : 0xe53935, { rx: 0.12, rund: 0.01 });
  [0.65, 2.25].forEach(function (x) { B.z(0.025, 0.025, 2.25, x, 0, 1.8, F.weiss, { seg: 5 }); });
} });
/* 🚂 Bimmelbahn (Kinder-Eisenbahn): kleine Lok mit großem Schornstein + offene Wagen mit Sonnendach – schauen nach +x */
typ('bimmellok', { form: 'box', laut: 'metall', wert: 2, farben: [0xe53935, 0x1e88e5, 0x43a047], bau: function (B) {
  B.q(2.0, 0.22, 1.0, 0.05, 0.22, 0, W, { rund: 0.05 });
  radsatz(B, -0.5, 0.24, 0.5, F.gold); radsatz(B, 0.55, 0.24, 0.5, F.gold);
  B.z(0.42, 0.42, 1.15, 0.42, 0.92 - 0.575, 0, 0xfdd835, { rz: PI / 2, seg: 20 });                       // Kessel
  [0.1, 0.55].forEach(function (x) { B.t(0.43, 0.035, x, 0.92, 0, W, { ry: PI / 2, segR: 22 }); });
  B.z(0.43, 0.43, 0.06, 1.0, 0.92 - 0.03, 0, W, { rz: PI / 2, seg: 20 });
  B.k(0.11, 1.04, 0.98, 0, F.lampe, { leucht: 1, rau: 0.1 });
  B.z(0.11, 0.15, 0.42, 0.78, 1.28, 0, DUNKEL, { seg: 10 }); B.z(0.22, 0.12, 0.18, 0.78, 1.7, 0, W, { seg: 12 });   // Schornstein
  B.k(0.14, 0.32, 1.32, 0, F.gold, { sy: 0.8, met: 0.4 });
  var rae = new T.Shape(); rae.moveTo(1.02, 0.1); rae.lineTo(1.35, 0.1); rae.lineTo(1.02, 0.5); rae.lineTo(1.02, 0.1);
  B.e(rae, 0.8, 0, 0, 0, F.dunkelgrau);
  B.q(0.8, 0.95, 1.0, -0.55, 0.44, 0, W, { rund: 0.07 });                                                     // Führerhaus
  [-1, 1].forEach(function (zs) { B.q(0.45, 0.34, 0.04, -0.55, 0.95, zs * 0.5, 0x90caf9, { rund: 0.05, rau: 0.1 }); });
  B.q(0.04, 0.3, 0.6, -0.14, 0.97, 0, 0x90caf9, { rund: 0.04, rau: 0.1 });
  B.q(1.0, 0.1, 1.15, -0.55, 1.39, 0, 0xfdd835, { rund: 0.05 });
  B.e(stern(5, 0.2, 0.08), 0.04, -0.55, 0.72, 0.52, 0xfdd835);
  B.q(0.15, 0.12, 0.2, -1.02, 0.3, 0, F.dunkelgrau, { rund: 0.03 });
} });
typ('bimmelwagen', { form: 'box', laut: 'metall', farben: [0x1e88e5, 0x43a047, 0x8e24aa, 0xff7043, 0x00acc1, 0xec407a], bau: function (B) {
  B.q(1.6, 0.2, 0.92, 0, 0.22, 0, F.dunkelgrau, { rund: 0.04 });
  radsatz(B, -0.45, 0.24, 0.46, F.gold); radsatz(B, 0.45, 0.24, 0.46, F.gold);
  B.q(1.55, 0.42, 0.95, 0, 0.42, 0, W, { rund: 0.12 });
  B.q(1.57, 0.06, 0.97, 0, 0.66, 0, F.weiss, { rund: 0.03 });
  [-0.32, 0.32].forEach(function (x) { B.q(0.32, 0.12, 0.78, x, 0.7, 0, F.hellholz, { rund: 0.04 }); B.q(0.07, 0.32, 0.78, x - 0.15, 0.78, 0, F.hellholz, { rund: 0.03 }); });
  [[-0.72, -0.4], [-0.72, 0.4], [0.72, -0.4], [0.72, 0.4]].forEach(function (p) { B.q(0.05, 0.78, 0.05, p[0], 0.82, p[1], F.weiss, { rund: 0 }); });
  for (var i = 0; i < 5; i++) B.q(0.34, 0.07, 1.06, -0.68 + i * 0.34, 1.6, 0, i % 2 ? F.weiss : W, { rund: 0.02 });   // gestreiftes Sonnendach
  for (var j = 0; j < 5; j++) [-1, 1].forEach(function (zs) { B.p(0.3, 0.16, 0.03, -0.68 + j * 0.34, 1.44, zs * 0.53, j % 2 ? W : F.gelb, { rz: PI }); });
  [-0.86, 0.86].forEach(function (x) { B.q(0.14, 0.1, 0.18, x, 0.3, 0, F.dunkelgrau, { rund: 0.03 }); });
} });
/* Naschzeug + Kleinkram vom Rummel */
typ('luftballon', { form: 'zyl', laut: 'weich', farben: BUNT, bau: function (B) {
  B.k(0.42, 0, 2.3, 0, W, { sy: 1.2, rau: 0.22 }); B.k(0.07, -0.17, 2.55, 0.3, F.weiss, { sy: 1.5, rau: 0.1 });
  B.z(0.06, 0.02, 0.1, 0, 1.74, 0, W);
  B.r([[0, 1.76, 0], [0.08, 1.2, 0.04], [-0.05, 0.6, 0], [0, 0.1, 0]], 0.012, F.weiss, { seg: 10 });
  B.q(0.2, 0.12, 0.2, 0, 0, 0, F.gold, { rund: 0.05 });
} });
typ('liebesapfel', { form: 'kugel', laut: 'weich', bau: function (B) {
  B.z(0.3, 0.33, 0.03, 0, 0, 0, 0xb71c1c, { rau: 0.15 });
  B.k(0.3, 0, 0.3, 0, 0xd50000, { rau: 0.12, met: 0.1 }); B.k(0.07, 0.11, 0.48, 0.13, F.weiss, { sy: 0.55, rau: 0.1 });
  B.z(0.025, 0.025, 0.55, 0, 0.5, 0, F.hellholz, { seg: 6 });
} });
typ('popcorn', { form: 'zyl', laut: 'weich', bau: function (B) {
  B.l([[0, 0], [0.17, 0], [0.24, 0.6], [0.225, 0.6]], 0, 0, 0, F.weiss);
  B.z(0.2, 0.188, 0.12, 0, 0.12, 0, F.rot); B.z(0.231, 0.217, 0.12, 0, 0.38, 0, F.rot);
  var PC = [0xfff8e1, 0xffecb3, 0xffffff];
  for (var i = 0; i < 11; i++) { var a = i * 2.4, d = i < 7 ? 0.14 : 0.05; B.k(0.075, Math.cos(a) * d, 0.62 + (i < 7 ? 0 : 0.09), Math.sin(a) * d, PC[i % 3], { seg: 6, rau: 0.9 }); }
} });
typ('windraedchen', { form: 'zyl', laut: 'weich', bau: function (B) {   // (nicht „windrad“ – das ist das große auf dem Bauernhof)
  B.z(0.025, 0.03, 1.05, 0, 0, 0, F.hellholz, { seg: 6 });
  var s = new T.Shape(); s.moveTo(0, 0); s.lineTo(0.36, 0.06); s.lineTo(0.08, 0.36); s.lineTo(0, 0);
  for (var i = 0; i < 4; i++) B.e(s, 0.02, 0, 1.05, 0.05, [0xe53935, 0xfdd835, 0x1e88e5, 0x43a047][i], { rz: i * PI / 2 });
  B.k(0.045, 0, 1.05, 0.07, F.gold);
} });
typ('troete', { form: 'zyl', laut: 'weich', farben: BUNT, bau: function (B) {
  B.z(0.14, 0.035, 0.5, 0.05, 0.14 - 0.25, 0, W, { rz: -PI / 2, seg: 12 });
  B.t(0.14, 0.02, 0.3, 0.14, 0, F.gold, { ry: PI / 2 });
  B.z(0.04, 0.04, 0.12, -0.26, 0.14 - 0.06, 0, F.weiss, { rz: PI / 2, seg: 8 });
  [-0.05, 0.12].forEach(function (x) { var rr = 0.035 + (x + 0.2) / 0.5 * 0.105; B.t(rr + 0.004, 0.012, x, 0.14, 0, F.weiss, { ry: PI / 2 }); });
} });
typ('pupskissen', { form: 'kugel', laut: 'weich', farben: [0xec407a, 0xe53935, 0x43a047, 0x1e88e5], bau: function (B) {
  B.k(0.42, 0, 0.13, 0, W, { sy: 0.32, rau: 0.35 });
  B.z(0.05, 0.1, 0.26, 0.47, 0.08 - 0.13, 0, W, { rz: -PI / 2, rau: 0.35 });
  B.t(0.05, 0.015, 0.6, 0.08, 0, F.weiss, { ry: PI / 2 });
  B.k(0.06, -0.12, 0.24, 0.14, F.weiss, { sy: 0.4, rau: 0.2 });
} });
})();
/* 🕳️ Loch Nimmersatt – Teil 3: Motor (3D-Welt mit three.js + echte Physik mit Rapier)
   Idee: Dinge ruhen ohne Physik. Nahe an einem Loch bekommen sie einen Körper. Jedes Loch hat einen
   mitwandernden „Ring-Boden“ mit Loch in der Mitte – so kippen und fallen Dinge echt hinein. */
(function () {
'use strict';
var L = window.LochTeile;
var T = window.THREE, PI = Math.PI;
var R = null; // RAPIER nach init()

/* ---------- Kollisionsgruppen ---------- */
var MAXLOCH = 6;
var M_BODEN = 1, M_FERN = 2, M_FEST = 4;
function M_RING(k) { return 1 << (3 + k); }
function M_NAH(k) { return 1 << (9 + k); }
var ALLE_NAH = 0; for (var k0 = 0; k0 < MAXLOCH; k0++) ALLE_NAH |= M_NAH(k0);
function grp(m, f) { return (((m & 0xffff) << 16) | (f & 0xffff)) >>> 0; }
var G_BODEN = grp(M_BODEN, M_FERN);
var G_FERN = grp(M_FERN, M_BODEN | M_FERN | M_FEST | ALLE_NAH);
var G_FEST = grp(M_FEST, M_FERN | ALLE_NAH);
function G_RING(k) { return grp(M_RING(k), M_NAH(k)); }
function G_NAH(k) { return grp(M_NAH(k), M_RING(k) | ALLE_NAH | M_FERN | M_FEST); }

/* ---------- Geometrie-Speicher: je Ding eine feine und eine schlichte Fassung ---------- */
var geoCache = {}, FEIN_HOCH = 2.4, FEIN_NIEDRIG = 1;
function geometrie(typ, grob) {
  var k = typ.key + (grob ? '|g' : '|f');
  if (!geoCache[k]) {
    L.feinheit(grob ? FEIN_NIEDRIG : FEIN_HOCH);
    var B = new L.Bau({ rau: typ.rau, met: typ.met }); typ.bau(B); geoCache[k] = B.fertig();
    L.feinheit(FEIN_HOCH);
  }
  return geoCache[k];
}
L.geometrie = function (typ) { return geometrie(typ, false); };
/* eine frische Form nur für kurz (Sticker-Album): wird nicht gemerkt – der Aufrufer wirft sie danach weg */
L.geometrieFrisch = function (typ) {
  var k = typ.key + '|f'; if (geoCache[k]) return { geo: geoCache[k], geteilt: true };
  L.feinheit(FEIN_HOCH); var B = new L.Bau({ rau: typ.rau, met: typ.met }); typ.bau(B);
  return { geo: B.fertig(), geteilt: false };
};
L.setzeFeinheiten = function (hoch, niedrig) {
  if (hoch === FEIN_HOCH && niedrig === FEIN_NIEDRIG) return;
  FEIN_HOCH = hoch; FEIN_NIEDRIG = niedrig;
  Object.keys(geoCache).forEach(function (k) { geoCache[k].dispose(); }); geoCache = {};
};

/* ---------- Material mit Fenstern, Leuchten, Dunkel-im-Loch ---------- */
function objektMaterial(U) {
  var m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0 });
  m.onBeforeCompile = function (sh) {
    sh.uniforms.uNacht = U.uNacht; sh.uniforms.uTiefe = U.uTiefe; sh.uniforms.uGlas = U.uGlas;
    sh.uniforms.uKam = U.uKam; sh.uniforms.uSicht = U.uSicht;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 extra;\nattribute vec2 mat;\nvarying vec2 vMat;\nvarying vec4 vExtra;\nvarying vec3 vOPos;\nvarying vec3 vONorm;\nvarying float vWY;\nvarying float vInst;\nvarying vec3 vWP;')
      .replace('#include <color_vertex>', [
        '#if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )',
        ' vColor = vec4( 1.0 );',
        '#endif',
        '#ifdef USE_COLOR',
        ' vColor.rgb *= color;',
        '#endif',
        '#ifdef USE_INSTANCING_COLOR',
        ' vColor.rgb *= mix( vec3( 1.0 ), instanceColor.rgb, extra.z );',
        '#endif',
        'vExtra = extra; vMat = mat; vOPos = position; vONorm = normal;',
        '#ifdef USE_INSTANCING',
        ' vInst = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.61;',
        '#else',
        ' vInst = 0.0;',
        '#endif'
      ].join('\n'))
      .replace('#include <project_vertex>', [
        '#include <project_vertex>',
        'vec4 lochWP = vec4( transformed, 1.0 );',
        '#ifdef USE_INSTANCING',
        ' lochWP = instanceMatrix * lochWP;',
        '#endif',
        'lochWP = modelMatrix * lochWP;',
        'vWY = lochWP.y; vWP = lochWP.xyz;'
      ].join('\n'));
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNacht;\nuniform float uTiefe;\nuniform vec3 uGlas;\nuniform vec3 uKam;\nuniform vec4 uSicht;\nvarying vec2 vMat;\nvarying vec4 vExtra;\nvarying vec3 vOPos;\nvarying vec3 vONorm;\nvarying float vWY;\nvarying float vInst;\nvarying vec3 vWP;\nfloat lochFensterLicht = 0.0;\nfloat lochFen = 0.0;')
      // Was zwischen Kamera und eigenem Loch steht, wird durchsichtig (gerastert), damit man das Loch immer sieht
      .replace('#include <clipping_planes_fragment>', [
        '#include <clipping_planes_fragment>',
        'if ( uSicht.w > 0.5 ) {',
        '  vec3 lz = vec3( uSicht.x, 0.0, uSicht.y ) - uKam; float lL = length( lz ); vec3 ld = lz / lL;',
        '  vec3 lp = vWP - uKam; float lt = dot( lp, ld ); float lq = lt / lL;',
        '  float lperp = length( lp - ld * lt ), lR = uSicht.z * clamp( lq * 1.15, 0.0, 1.0 );',
        '  if ( lq > 0.05 && lt < lL - uSicht.z * 0.75 && lperp < lR ) {',
        '    float lf = smoothstep( lR, lR * 0.6, lperp );',
        '    float ign = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );',
        '    if ( ign < lf * 0.86 ) discard;',
        '  }',
        '}'
      ].join('\n'))
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( vMat.x, 0.07, lochFen );')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix( vMat.y, 0.55, lochFen * ( 1.0 - uNacht ) );')
      .replace('#include <color_fragment>', [
        '#include <color_fragment>',
        'if ( vExtra.x > 0.0 && abs( vONorm.y ) < 0.6 ) {',
        '  float u = vExtra.y < 0.0 ? atan( vOPos.z, vOPos.x ) * length( vOPos.xz ) : ( abs( vONorm.x ) > 0.5 ? vOPos.z : vOPos.x );',
        '  float fb = abs( vExtra.y );',
        '  float fu = fract( u / fb ); float fv = fract( vOPos.y / vExtra.x );',
        '  float fen = step( 0.2, fu ) * step( fu, 0.8 ) * step( 0.3, fv ) * step( fv, 0.82 ) * step( 0.6, vOPos.y );',
        '  float h = fract( sin( dot( floor( vec2( u / fb, vOPos.y / vExtra.x ) ) + vec2( vInst, vInst * 1.7 ), vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );',
        '  vec3 glas = mix( uGlas * ( 0.8 + 0.35 * h ), vec3( 0.12, 0.13, 0.2 ), uNacht * 0.85 );',
        '  diffuseColor.rgb = mix( diffuseColor.rgb, glas, fen ); lochFen = fen;',
        '  lochFensterLicht = fen * step( 0.42, h ) * uNacht;',
        '}'
      ].join('\n'))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3( 1.0, 0.78, 0.42 ) * lochFensterLicht * 0.95 + diffuseColor.rgb * vExtra.w * ( 0.25 + 0.75 * uNacht );')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb *= clamp( 1.0 + vWY / uTiefe, 0.0, 1.0 );');
  };
  m.customProgramCacheKey = function () { return 'loch-objekt-3'; };
  return m;
}

/* ---------- Himmel als Licht-Umgebung (weiche Rundum-Beleuchtung + Spiegelungen) ---------- */
function himmelUmgebung(renderer, nacht, bodenFarbe) {
  var sz = new T.Scene(), geo = new T.SphereGeometry(50, 48, 24), pos = geo.attributes.position, cols = [];
  var oben = new T.Color(nacht ? 0x0b1430 : 0x3f86d6), mitte = new T.Color(nacht ? 0x2a3a66 : 0xd9ecfb), unten = new T.Color(bodenFarbe || 0x6f8a4a), c = new T.Color();
  if (nacht) unten.multiplyScalar(0.25);
  for (var i = 0; i < pos.count; i++) {
    var y = pos.getY(i) / 50;
    if (y > 0) c.copy(mitte).lerp(oben, Math.pow(y, 0.6)); else c.copy(mitte).lerp(unten, Math.min(1, -y * 4));
    var hell = nacht ? 0.6 : 1.25; cols.push(c.r * hell, c.g * hell, c.b * hell);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
  sz.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  var sonne = new T.Mesh(new T.SphereGeometry(nacht ? 2.5 : 4, 16, 8), new T.MeshBasicMaterial({ color: nacht ? new T.Color(0.6, 0.7, 1).multiplyScalar(4) : new T.Color(1, 0.94, 0.82).multiplyScalar(40) }));
  sonne.position.set(-22, 38, 14); sz.add(sonne);
  var pm = new T.PMREMGenerator(renderer), tex = pm.fromScene(sz, 0.015).texture;
  pm.dispose(); geo.dispose();
  return tex;
}

/* feines Muster, damit der Boden aus der Nähe nicht glatt wie Plastik wirkt */
var detailTex = null;
function bodenDetail() {
  if (detailTex) return detailTex;
  var n = 256, c = document.createElement('canvas'); c.width = c.height = n;
  var g = c.getContext('2d', { willReadFrequently: true }), img = g.createImageData(n, n), r = L.zufall ? L.zufall(99) : Math.random;
  var feld = function (gr) { var a = []; for (var i = 0; i < gr * gr; i++) a.push(r()); return function (x, y) { x = x * gr / n; y = y * gr / n; var x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); var q = function (i, j) { return a[((j % gr + gr) % gr) * gr + ((i % gr + gr) % gr)]; }; return (q(x0, y0) * (1 - fx) + q(x0 + 1, y0) * fx) * (1 - fy) + (q(x0, y0 + 1) * (1 - fx) + q(x0 + 1, y0 + 1) * fx) * fy; }; };
  var f1 = feld(8), f2 = feld(32), f3 = feld(128);
  for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
    var v = f1(x, y) * 0.45 + f2(x, y) * 0.35 + f3(x, y) * 0.2, k = (y * n + x) * 4, b = Math.round(v * 255);
    img.data[k] = img.data[k + 1] = img.data[k + 2] = b; img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  detailTex = new T.CanvasTexture(c); detailTex.wrapS = detailTex.wrapT = T.RepeatWrapping; detailTex.colorSpace = T.NoColorSpace;
  return detailTex;
}

/* Das gemalte Boden-Bild (bis 4096 Punkte) liegt auf der Grafikkarte und ginge am Handy im Hintergrund verloren. Darum wird es
   nach dem Laden in kleinen Streifen in den normalen Speicher geholt (alle 60 ms einer, das merkt man nicht). */
function bodenSichern(tex, halter) {
  var c = tex.image, s = c && c._si;
  if (!c || !c.getContext || c._sicher) return;
  if (s) { s.texs.push(tex); s.halter.push(halter); return; }
  s = c._si = { texs: [tex], halter: [halter] };
  var z = document.createElement('canvas'), g = c.getContext('2d'), x, y = 0, h;
  function weiter() {
    if (!s.texs.some(function (t) { return t.image === c && !t.seWeg; }) || (g.isContextLost && g.isContextLost())) { c._si = null; return; }
    if (!x) { z.width = c.width; z.height = c.height; x = z.getContext('2d', { willReadFrequently: true }); }
    h = Math.min(Math.max(32, Math.round(400000 / c.width)), c.height - y);
    try { x.putImageData(g.getImageData(0, y, c.width, h), 0, y); } catch (e) { c._si = null; return; }
    y += h; if (y < c.height) { setTimeout(weiter, 60); return; }
    if (g.isContextLost && g.isContextLost()) { c._si = null; return; }
    z._sicher = true; s.texs.forEach(function (t) { if (t.image === c) t.image = z; }); s.halter.forEach(function (o) { if (o.boden === c) o.boden = z; });
  }
  s.texs.forEach(function (t) { t.addEventListener('dispose', function () { t.seWeg = true; }); });
  setTimeout(weiter, 2500);
}

/* ---------- Boden mit Löchern ---------- */
function bodenMaterial(U, tex) {
  var m = new T.MeshStandardMaterial({ map: tex, roughness: 0.93, metalness: 0 });
  m.onBeforeCompile = function (sh) {
    sh.uniforms.uLoch = U.uLoch; sh.uniforms.uLochRand = U.uLochRand; sh.uniforms.uDetail = { value: bodenDetail() };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vBodenXZ;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvBodenXZ = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec4 uLoch[' + MAXLOCH + '];\nuniform float uLochRand;\nuniform sampler2D uDetail;\nvarying vec2 vBodenXZ;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= 0.8 + 0.4 * texture2D( uDetail, vBodenXZ * 0.21 ).r * ( 0.6 + 0.4 * texture2D( uDetail, vBodenXZ * 0.031 ).r ) * 1.25;')
      .replace('#include <clipping_planes_fragment>', [
        '#include <clipping_planes_fragment>',
        'float lochSchatten = 1.0;',
        'for ( int i = 0; i < ' + MAXLOCH + '; i++ ) {',
        '  vec4 lo = uLoch[i];',
        '  if ( lo.w > 0.5 ) {',
        '    float d = distance( vBodenXZ, lo.xy );',
        '    if ( d < lo.z ) discard;',
        '    lochSchatten = min( lochSchatten, mix( 0.42, 1.0, smoothstep( lo.z, lo.z * ( 1.0 + uLochRand ), d ) ) );',
        '  }',
        '}'
      ].join('\n'))
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb *= lochSchatten;');
  };
  m.customProgramCacheKey = function () { return 'loch-boden-2'; };
  return m;
}

/* ---------- Loch-Optik: tiefschwarz, mit feinem Rand ---------- */
function lochOptik(motor, loch) {
  var gr = new T.Group();
  // Schlund: offener Zylinder innen (Rückseite) – ganz oben ein Hauch Grau, sonst Schwarz
  var zg = new T.CylinderGeometry(1, 1, 1, 64, 8, true);
  var pos = zg.attributes.position, cols = [];
  for (var i = 0; i < pos.count; i++) { var t = pos.getY(i) + 0.5; var c = 0.045 * Math.pow(t, 6); cols.push(c, c, c); }
  zg.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); zg.translate(0, -0.5, 0);
  var schlund = new T.Mesh(zg, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, toneMapped: false }));
  var boden = new T.Mesh(new T.CircleGeometry(1, 48), new T.MeshBasicMaterial({ color: 0x000000, fog: false, toneMapped: false }));
  boden.rotation.x = -PI / 2;
  // Rand: feiner Ring (Standard schwarz; Looks färben ihn später)
  var randMat = new T.MeshBasicMaterial({ color: loch.farbe != null ? loch.farbe : 0x050505, fog: true });
  var rand = new T.Mesh(new T.RingGeometry(1, 1.04, 96, 1), randMat);
  rand.rotation.x = -PI / 2;
  gr.add(schlund); gr.add(boden); gr.add(rand);
  motor.szene.add(gr);
  loch.optik = { gruppe: gr, schlund: schlund, boden: boden, rand: rand, randMat: randMat };
}

/* ======================================================================= */
function Motor(platz, opts) {
  this.platz = platz; this.opts = opts || {};
  this.objekte = []; this.aktiv = []; this.loecher = [];
  this.zellen = new Map(); this.zelle = 16;
  this.qualitaet = this.opts.qualitaet || 'schoen';
  this.zeit = 0; this.bereit = false;
  this.onGefressen = null;
  this._wackel = [];
}
L.Motor = Motor;

Motor.prototype.init = function () {
  var self = this;
  return R ? Promise.resolve(this._aufbau()) : window.RAPIER.init().then(function () { R = window.RAPIER; self._aufbau(); });
};

Motor.prototype._aufbau = function () {
  var schoen = this.qualitaet === 'schoen';
  // Akku-Schonung: am Handy etwas weniger Bildpunkte und kleinere Schattenkarte – sieht fast gleich aus, wird aber nicht so warm
  var handy = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  L.setzeFeinheiten(schoen ? 2.4 : 1.4, schoen ? 1 : 0.8);
  var r = this.renderer = new T.WebGLRenderer({ antialias: true, powerPreference: handy ? 'default' : 'high-performance' });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, schoen ? (handy ? 1.75 : 2) : 1.25));
  this.prMax = r.getPixelRatio();
  r.shadowMap.enabled = true; r.shadowMap.type = schoen ? T.PCFSoftShadowMap : T.PCFShadowMap;
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.0;
  r.domElement.className = 'ln-leinwand';
  /* Nach einem Ausfall (Spiel lag am Handy im Hintergrund): Licht, Spiegelungen und Schatten neu, sonst bleibt die Welt dunkel */
  var ich = this;
  r.domElement.addEventListener('webglcontextrestored', function () {
    if (ich.renderer !== r || !ich._umgebungAus) return;
    ich._umgebung = himmelUmgebung(r, ich._umgebungAus[0], ich._umgebungAus[1]); ich.szene.environment = ich._umgebung; r.shadowMap.needsUpdate = true;
    [0, 300, 1200].forEach(function (ms) { setTimeout(function () { if (ich.renderer === r) ich.rendern(); }, ms); });
  });
  this.platz.appendChild(r.domElement);
  this.szene = new T.Scene();
  this.kamera = new T.PerspectiveCamera(50, 1, 0.1, 5000);
  this.U = {
    uNacht: { value: 0 }, uTiefe: { value: 2 }, uGlas: { value: new T.Color(0x9fd3f2) },
    uLoch: { value: [] }, uLochRand: { value: 0.22 },
    uKam: { value: new T.Vector3() }, uSicht: { value: new T.Vector4(0, 0, 0, 0) }
  };
  for (var i = 0; i < MAXLOCH; i++) this.U.uLoch.value.push(new T.Vector4(0, 0, 0, 0));
  this.material = objektMaterial(this.U);
  this.himmel = new T.HemisphereLight(0xdff1ff, 0x6a7a4a, 0.25);
  this.sonne = new T.DirectionalLight(0xfff4e0, 2.4);
  this.sonne.castShadow = true;
  var sk = schoen ? (handy ? 2048 : 4096) : 1024;
  this.sonne.shadow.mapSize.set(sk, sk);
  this.sonne.shadow.bias = -0.0006; this.sonne.shadow.normalBias = 0.02;
  this.szene.add(this.himmel); this.szene.add(this.sonne); this.szene.add(this.sonne.target);
  this.szene.fog = new T.Fog(0xbfe3ff, 100, 400);
  this.bereit = true;
  this.groesse();
};

Motor.prototype.groesse = function () {
  if (!this.renderer) return;
  var w = this.platz.clientWidth || 1, h = this.platz.clientHeight || 1;
  this.renderer.setSize(w, h, false);
  this.kamera.aspect = w / h; this.kamera.updateProjectionMatrix();
};

/* ---------- Welt laden ----------
   welt = { groesse:[breite, tiefe], boden: Canvas, himmel: Farbe, nacht: 0..1, glas: Farbe,
            objekte: [{typ:'apfel', x, z, ry, s, farbe, gold, boss}] } */
Motor.prototype.ladeWelt = function (welt) {
  this.leeren();
  this.welt = welt;
  var self = this, S = this.szene;
  this.physik = new R.World({ x: 0, y: -20, z: 0 });
  this.physik.timestep = 1 / 60;
  // fester Boden (für „ferne“ bewegte Dinge)
  // 💥 Durchbruch: hinter dem Zaun liegt schon die nächste, größere Welt (welt.ring) – Boden + Physik reichen bis dorthin
  var ring = welt.ring || null, aw = ring ? ring.groesse[0] : welt.groesse[0], at = ring ? ring.groesse[1] : welt.groesse[1];
  var gb = this.physik.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(0, -5, 0));
  this.physik.createCollider(R.ColliderDesc.cuboid(aw, 5, at).setCollisionGroups(G_BODEN).setFriction(0.8), gb);
  // Boden-Optik
  var tex = new T.CanvasTexture(welt.boden);
  tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
  var bw = welt.groesse[0], bt = welt.groesse[1];
  this.bodenMesh = new T.Mesh(new T.PlaneGeometry(bw, bt), bodenMaterial(this.U, tex));
  this.bodenMesh.rotation.x = -PI / 2; this.bodenMesh.receiveShadow = true;
  S.add(this.bodenMesh); bodenSichern(tex, welt);
  if (ring) {     // Boden der Nachbar-Welt (liegt knapp darunter; die Mitte deckt der eigene Boden ab) – zeigt das Loch genauso
    var rtex = new T.CanvasTexture(ring.boden); rtex.colorSpace = T.SRGBColorSpace; rtex.anisotropy = tex.anisotropy;
    if (ring.ausschnitt) { rtex.repeat.set(ring.ausschnitt[0], ring.ausschnitt[1]); rtex.offset.set((1 - ring.ausschnitt[0]) / 2, (1 - ring.ausschnitt[1]) / 2); }
    this.ringBoden = new T.Mesh(new T.PlaneGeometry(aw, at), bodenMaterial(this.U, rtex));
    this.ringBoden.rotation.x = -PI / 2; this.ringBoden.position.y = -0.02; this.ringBoden.receiveShadow = true;
    S.add(this.ringBoden); bodenSichern(rtex, ring);
  }
  this._rand(aw, at, welt.umland);
  // 🏔️ Kulisse rund um die Welt (Berge, Hügel …) – reiner Schmuck, keine Physik
  this.kulisse = welt.kulisse ? welt.kulisse(T, this) : null;
  if (this.kulisse) S.add(this.kulisse);
  // Himmel & Licht
  var nacht = welt.nacht || 0;
  this.U.uNacht.value = nacht;
  this.U.uGlas.value.set(welt.glas || 0x9fd3f2);
  var hf = new T.Color(welt.himmel || 0xbfe3ff);
  S.background = hf; this.szene.fog.color.copy(hf);
  this.himmel.color.set(nacht > 0.5 ? 0x6f7fb8 : 0xe3f2ff); this.himmel.groundColor.set(nacht > 0.5 ? 0x1c2238 : 0x6a7a4a);
  this.himmel.intensity = nacht > 0.5 ? 0.35 : 0.25;
  this.sonne.color.set(nacht > 0.5 ? 0x9fb4ff : 0xfff4e0); this.sonne.intensity = nacht > 0.5 ? 0.6 : 2.4;
  if (this._umgebung) this._umgebung.dispose();
  this._umgebung = himmelUmgebung(this.renderer, nacht > 0.5, welt.umland); this._umgebungAus = [nacht > 0.5, welt.umland];
  S.environment = this._umgebung; S.environmentIntensity = nacht > 0.5 ? 0.5 : 0.95;
  this._tag = nacht > 0.2 ? null : { himmel: hf.clone(), sonne: this.sonne.color.clone(), sonneI: this.sonne.intensity, hemi: this.himmel.color.clone(), hemiI: this.himmel.intensity, envI: S.environmentIntensity, nacht: nacht, t: 0 };
  // Dinge als Instanzen
  this.meshes = []; this.lagen = [];
  this.nachladen(welt.objekte);
  this.dreher = [];
  this.gesamtWert = this.objekte.reduce(function (a, o) { return a + o.wert; }, 0);
  this.gesamtFlaeche = this.objekte.reduce(function (a, o) { return a + (o.zustand === 4 || o.extra || o.zusatz ? 0 : o.flaeche); }, 0);
  this.restWert = this.gesamtWert; this.anzahlGefressen = 0;
  this.setzeWetter(welt.wetter || null);
  return this;
};

/* Dinge (dazu) laden: je Sorte EINE Instanz-Gruppe – kommt eine Sorte später nochmal dazu (💥 nächster Ring),
   wird ihre Gruppe einfach größer neu angelegt (Gegessenes fliegt dabei raus). Gibt die neuen Dinge zurück. */
Motor.prototype.nachladen = function (liste, dazu) {
  var self = this, S = this.szene, nachTyp = {}, neu = [];
  var q = new T.Quaternion(), col = new T.Color(), yAchse = new T.Vector3(0, 1, 0);
  liste.forEach(function (o) { (nachTyp[o.typ] = nachTyp[o.typ] || []).push(o); });
  Object.keys(nachTyp).forEach(function (key) {
    var typ = L.TYPEN[key]; if (!typ) { console.warn('Unbekannter Typ', key); return; }
    var dazu = nachTyp[key], geo = geometrie(typ, false), geoG = geometrie(typ, true), bb = geo.boundingBox;
    var lage = null;
    for (var a = 0; a < self.lagen.length; a++) if (self.lagen[a].typ === typ) { lage = self.lagen[a]; break; }
    if (lage) lage.liste = lage.liste.filter(function (o) { return o.zustand !== 4 || o.extra || o.typ.extra || o.vorrat; });   // Gegessenes muss nicht mehr mit
    else { lage = { typ: typ, liste: [], fein: null, grob: null }; self.lagen.push(lage); }
    var platz = lage.liste.length + dazu.length;
    [['fein', geo], ['grob', geoG]].forEach(function (z) {
      var alt = lage[z[0]];
      var mesh = new T.InstancedMesh(z[1], self.material, platz);
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.count = 0;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.setColorAt(0, col.set(0xffffff)); mesh.instanceColor.setUsage(T.DynamicDrawUsage);
      if (alt) { S.remove(alt); var mi = self.meshes.indexOf(alt); if (mi >= 0) self.meshes.splice(mi, 1); alt.dispose(); }
      lage[z[0]] = mesh; S.add(mesh); self.meshes.push(mesh);
    });
    dazu.forEach(function (o, i) {
      var sk = o.s || 1;
      q.setFromAxisAngle(yAchse, o.ry || 0);
      var fa = o.farbe != null ? o.farbe : (typ.farben ? typ.farben[(Math.abs(Math.floor(o.x * 7.3 + o.z * 3.1)) + i) % typ.farben.length] : 0xffffff);
      col.set(fa);
      var ob = {
        id: self.objekte.length, typ: typ, s: sk, m: new Float32Array(16), farbe: [col.r, col.g, col.b],
        x: o.x, y: o.y || 0, z: o.z, q: q.clone(), ry: o.ry || 0,
        zustand: 0, body: null, loch: -1, gold: !!o.gold, boss: !!o.boss, extra: o.extra || typ.extra || null,
        fy: 0, fvy: 0, fdreh: 0,
        skript: !!o.skript, daten: o.daten || null,     // skript: bewegt das Spiel selbst (z. B. sinkende Turm-Stockwerke) – nie Physik
        zusatz: !!o.zusatz                              // zusatz: zählt nicht zur „% der Welt“ (z. B. die Nachbar-Welt hinter dem Zaun)
      };
      self._masse(ob, bb);
      self._zeichne(ob);
      lage.liste.push(ob); self.objekte.push(ob); neu.push(ob);
      if (o.ruht) { ob.zustand = 4; ob.wert = 0; ob.vorrat = true; } else if (!ob.skript) self._indexRein(ob);     // vorrat: wartet unsichtbar (Leckerli-Regen …)
      if (ob.extra) ob.wert = 0;
      if (dazu) { self.gesamtWert += ob.wert; self.restWert += ob.wert; }
    });
  });
  return neu;
};
/* Rand um die Welt: Umland-Scheibe + Rahmen bis zur Kante (wird beim Wachsen neu angelegt) + fester Physik-Boden */
Motor.prototype._rand = function (bw, bt, farbe) {
  var S = this.szene;
  if (this.umland) { S.remove(this.umland); S.remove(this.rahmen); [this.umland, this.rahmen].forEach(function (m) { m.geometry.dispose(); m.material.dispose(); }); }
  var um = new T.Mesh(new T.RingGeometry(Math.hypot(bw, bt) * 0.5, Math.hypot(bw, bt) * 6, 48, 1), new T.MeshStandardMaterial({ color: farbe || 0x7cc44a, roughness: 0.95 }));
  um.rotation.x = -PI / 2; um.position.y = -0.05; S.add(um); this.umland = um;
  var form = new T.Shape(); var R3 = Math.hypot(bw, bt) * 0.5 + 2;
  form.moveTo(-R3, -R3); form.lineTo(R3, -R3); form.lineTo(R3, R3); form.lineTo(-R3, R3); form.lineTo(-R3, -R3);
  var innen = new T.Path(); innen.moveTo(-bw / 2, -bt / 2); innen.lineTo(-bw / 2, bt / 2); innen.lineTo(bw / 2, bt / 2); innen.lineTo(bw / 2, -bt / 2); innen.lineTo(-bw / 2, -bt / 2);
  form.holes.push(innen);
  var rahmen = new T.Mesh(new T.ShapeGeometry(form), new T.MeshStandardMaterial({ color: farbe || 0x7cc44a, roughness: 0.95 }));
  rahmen.rotation.x = -PI / 2; rahmen.position.y = -0.04; S.add(rahmen); this.rahmen = rahmen;
};
/* ♾️ Noch ein Ring (Endlos): Boden als „Bilderrahmen“ um das Bisherige, Rand + Physik-Boden + Landschaft weiter draußen */
Motor.prototype.ringDazu = function (ring, innenB, innenT) {
  var S = this.szene, aw = ring.groesse[0], at = ring.groesse[1];
  var form = new T.Shape();
  form.moveTo(-aw / 2, -at / 2); form.lineTo(aw / 2, -at / 2); form.lineTo(aw / 2, at / 2); form.lineTo(-aw / 2, at / 2); form.lineTo(-aw / 2, -at / 2);
  var loch = new T.Path(); loch.moveTo(-innenB / 2, -innenT / 2); loch.lineTo(-innenB / 2, innenT / 2); loch.lineTo(innenB / 2, innenT / 2); loch.lineTo(innenB / 2, -innenT / 2); loch.lineTo(-innenB / 2, -innenT / 2);
  form.holes.push(loch);
  var g = new T.ShapeGeometry(form), pos = g.attributes.position, uv = g.attributes.uv;
  for (var i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / aw + 0.5, pos.getY(i) / at + 0.5);   // Bild über die ganze Fläche spannen
  var tex = new T.CanvasTexture(ring.boden); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  if (ring.ausschnitt) { tex.repeat.set(ring.ausschnitt[0], ring.ausschnitt[1]); tex.offset.set((1 - ring.ausschnitt[0]) / 2, (1 - ring.ausschnitt[1]) / 2); }
  var m = new T.Mesh(g, bodenMaterial(this.U, tex)); m.rotation.x = -PI / 2; m.position.y = -0.02; m.receiveShadow = true;
  S.add(m); (this.ringBoeden = this.ringBoeden || []).push(m); bodenSichern(tex, ring);
  if (ring.umland != null) this.welt.umland = ring.umland;
  this._rand(aw, at, this.welt.umland);
  var gb = this.physik.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(0, -5, 0));
  this.physik.createCollider(R.ColliderDesc.cuboid(aw, 5, at).setCollisionGroups(G_BODEN).setFriction(0.8), gb);
  this.welt.ring = ring;
  if (this.kulisse) { S.remove(this.kulisse); this.kulisse.traverse(function (k) { if (k.geometry) k.geometry.dispose(); if (k.material) { if (k.material.map) k.material.map.dispose(); if (k.material.emissiveMap) k.material.emissiveMap.dispose(); k.material.dispose(); } }); this.kulisse = null; }
  this.kulisse = this.welt.kulisse ? this.welt.kulisse(T, this) : null;
  if (this.kulisse) S.add(this.kulisse);
};
/* Weit drinnen Liegengebliebenes still wegräumen (schont das Handy, wenn die Welt riesig wird) */
Motor.prototype.ausraeumen = function (wer) {
  var self = this, n = 0;
  this.objekte.forEach(function (o) {
    if (o.zustand !== 0 || o.extra || o.skript || !wer(o)) return;      // nur ruhig Liegendes (nichts, das gerade kippt oder fällt)
    self._indexRaus(o);
    self.restWert -= o.wert || 0;
    o.zustand = 4; n++;
  });
  return n;
};

/* 🌅 Abendstimmung: t = 0 (Tag wie geladen) … 1 (warmes Abendrot). Nur bei Tag-Welten. */
var _abendHimmel = new T.Color(0xffb08a), _abendSonne = new T.Color(0xff9450), _abendHemi = new T.Color(0xffc0a0);
Motor.prototype.abendrot = function (t) {
  var b = this._tag; if (!b) return;
  t = Math.max(0, Math.min(1, t)); if (Math.abs(t - b.t) < 0.004) return; b.t = t;
  var S = this.szene, k = t * t * (3 - 2 * t);
  S.background.copy(b.himmel).lerp(_abendHimmel, 0.62 * k); S.fog.color.copy(S.background);
  this.sonne.color.copy(b.sonne).lerp(_abendSonne, k);
  this.himmel.color.copy(b.hemi).lerp(_abendHemi, k); this.himmel.intensity = b.hemiI + (0.6 - b.hemiI) * k;
  S.environmentIntensity = b.envI + (0.55 - b.envI) * k;
  this.U.uNacht.value = b.nacht + (0.42 - b.nacht) * Math.max(0, (k - 0.35) / 0.65);   // in der Dämmerung gehen Fenster + Lampen an
};

/* Maße eines Dings aus seiner Form + Größe */
Motor.prototype._masse = function (ob, bb) {
  var sk = ob.s, w = (bb.max.x - bb.min.x) * sk, h = (bb.max.y - bb.min.y) * sk, d = (bb.max.z - bb.min.z) * sk;
  ob.w = w; ob.h = h; ob.d = d;
  ob.cx = (bb.max.x + bb.min.x) / 2 * sk; ob.cy = (bb.max.y + bb.min.y) / 2 * sk; ob.cz = (bb.max.z + bb.min.z) / 2 * sk;
  ob.groesse = Math.max(w, d); ob.minBreite = Math.min(w, d); ob.rad = Math.hypot(w, d) / 2;
  if (ob.typ.ganz) ob.minBreite = ob.groesse;   // z. B. Kran: erst schluckbar, wenn er GANZ passt (sonst schubst seine große Kiste alles weg)
  else if (ob.typ.passt) ob.minBreite = Math.max(ob.minBreite, ob.groesse * ob.typ.passt);   // lange Riesen (Lok): erst, wenn das Loch fast so groß ist – sonst kippen sie hinein und werden mitgeschleift
  ob.kugelR = Math.sqrt(w * w + h * h + d * d) / 2;
  ob.flaeche = w * d * 0.7;                                   // Grundfläche → Wachstum
  ob.wert = Math.max(0.05, w * d * 0.6 + w * d * h * 0.06) * (ob.typ.wert || 1);   // Punkte
};
/* ein ruhendes Extra (Stern, Uhr …) an einer Stelle auftauchen lassen */
Motor.prototype.belebe = function (o, x, z, s) {
  if (o.zustand !== 4) return false;
  o.s = s; this._masse(o, geometrie(o.typ, false).boundingBox); o.wert = 0;
  o.x = x; o.y = 0; o.z = z; o.q.identity(); o.zustand = 0; o.loch = -1; o.geboren = this.zeit;
  this._indexRein(o); this._zeichne(o);
  if (this.dreher.indexOf(o) < 0) this.dreher.push(o);
  return true;
};
/* ein Extra wieder verschwinden lassen (ohne Fressen) */
Motor.prototype.ruhe = function (o) {
  if (o.zustand === 4) return;
  if (o.body) this._koerperWeg(o);
  if (o.zustand === 0) this._indexRaus(o);
  o.zustand = 4;
};

Motor.prototype.leeren = function () {
  var S = this.szene, self = this;
  if (this.meshes) this.meshes.forEach(function (m) { S.remove(m); m.dispose(); });
  if (this.bodenMesh) { S.remove(this.bodenMesh); this.bodenMesh.geometry.dispose(); this.bodenMesh.material.map.dispose(); this.bodenMesh.material.dispose(); }
  if (this.ringBoden) { S.remove(this.ringBoden); this.ringBoden.geometry.dispose(); this.ringBoden.material.map.dispose(); this.ringBoden.material.dispose(); this.ringBoden = null; }
  if (this.ringBoeden) { this.ringBoeden.forEach(function (m) { S.remove(m); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); }); this.ringBoeden = null; }
  if (this.umland) {
    S.remove(this.umland); S.remove(this.rahmen);
    [this.umland, this.rahmen].forEach(function (m) { m.geometry.dispose(); m.material.dispose(); });
    this.umland = this.rahmen = null;
  }
  if (this.kulisse) {
    S.remove(this.kulisse);
    this.kulisse.traverse(function (m) { if (m.geometry) m.geometry.dispose(); if (m.material) { if (m.material.map) m.material.map.dispose(); if (m.material.emissiveMap) m.material.emissiveMap.dispose(); m.material.dispose(); } });
    this.kulisse = null;
  }
  this.loecher.forEach(function (l) { if (l.optik) S.remove(l.optik.gruppe); });
  if (this.physik) this.physik.free();
  this.physik = null; this.objekte = []; this.aktiv = []; this.loecher = []; this.zellen = new Map(); this.meshes = []; this.lagen = [];
  this.U.uLoch.value.forEach(function (v) { v.set(0, 0, 0, 0); });
  void self;
};

/* ---------- Raster für schnelles Suchen ---------- */
Motor.prototype._key = function (cx, cz) { return cx * 73856 + cz; };
Motor.prototype._indexRein = function (o) {
  var cx = Math.floor(o.x / this.zelle), cz = Math.floor(o.z / this.zelle), k = this._key(cx, cz);
  var z = this.zellen.get(k); if (!z) { z = []; this.zellen.set(k, z); }
  z.push(o); o.zk = k;
};
Motor.prototype._indexRaus = function (o) {
  var z = this.zellen.get(o.zk); if (!z) return;
  var i = z.indexOf(o); if (i >= 0) { z[i] = z[z.length - 1]; z.pop(); }
};
Motor.prototype.suche = function (x, z, rad, f) {
  var c = this.zelle, rr = rad + 60; // +60: große Dinge ragen über ihre Zelle hinaus
  var x0 = Math.floor((x - rr) / c), x1 = Math.floor((x + rr) / c), z0 = Math.floor((z - rr) / c), z1 = Math.floor((z + rr) / c);
  for (var i = x0; i <= x1; i++) for (var j = z0; j <= z1; j++) {
    var zl = this.zellen.get(this._key(i, j)); if (!zl) continue;
    for (var n = zl.length - 1; n >= 0; n--) f(zl[n]);
  }
};

/* ---------- Löcher ---------- */
Motor.prototype.neuesLoch = function (opt) {
  var k = this.loecher.length;
  var loch = { k: k, x: opt.x || 0, z: opt.z || 0, r: opt.r || 1, rSicht: opt.r || 1, farbe: opt.farbe != null ? opt.farbe : 0x050505, sog: opt.sog || 1,
    ringBody: null, ringR: 0, aktiv: true, vx: 0, vz: 0 };
  loch.ringBody = this.physik.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(loch.x, 0, loch.z));
  loch.ringCol = [];
  this._ringBauen(loch);
  lochOptik(this, loch);
  this.loecher.push(loch);
  return loch;
};
Motor.prototype._ringBauen = function (loch) {
  var w = this.physik, i;
  for (i = 0; i < loch.ringCol.length; i++) w.removeCollider(loch.ringCol[i], true);
  loch.ringCol = [];
  var N = 28, r = loch.rSicht, ri = r / Math.cos(PI / N), ro = r * 5 + 6, D = Math.max(6, r * 16);
  for (i = 0; i < N; i++) {
    var a0 = i * 2 * PI / N, a1 = (i + 1) * 2 * PI / N;
    var c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    var pts = new Float32Array([
      ri * c0, 0, ri * s0, ri * c1, 0, ri * s1, ro * c0, 0, ro * s0, ro * c1, 0, ro * s1,
      ri * c0, -D, ri * s0, ri * c1, -D, ri * s1, ro * c0, -D, ro * s0, ro * c1, -D, ro * s1]);
    var cd = R.ColliderDesc.convexHull(pts);
    if (!cd) continue;
    // glatter Ring-Boden: wenn das Loch fährt, zieht es die Dinge nicht mit
    cd.setCollisionGroups(G_RING(loch.k)).setFriction(0).setFrictionCombineRule(R.CoefficientCombineRule.Min).setRestitution(0.05);
    loch.ringCol.push(w.createCollider(cd, loch.ringBody));
  }
  loch.ringR = r; loch.ringAussen = ro; loch.tiefe = D;
};
Motor.prototype.lochEntfernen = function (loch) { // (für Duell: Loch kurz weg)
  loch.aktiv = false;
};
/* Ring mit „rundum“-Texturkoordinaten: u läuft um das Loch herum (wdh-mal), v von innen nach außen */
function ringGeo(innen, aussen, seg, wdh) {
  var pos = [], uv = [], idx = [], i;
  for (i = 0; i <= seg; i++) {
    var a = i / seg * PI * 2, c = Math.cos(a), s = Math.sin(a), u = i / seg * wdh;
    pos.push(c * innen, s * innen, 0, c * aussen, s * aussen, 0); uv.push(u, 0, u, 1);
  }
  for (i = 0; i < seg; i++) { var p = i * 2; idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); }
  var g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
Motor.prototype._leinwandTex = function (key, malen) {
  this._texe = this._texe || {};
  if (this._texe[key]) return this._texe[key];
  var t = new T.CanvasTexture(malen()); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 4;
  return (this._texe[key] = t);
};
/* Deko rund ums Loch: kreisende Bildchen (Sterne, Herzen, Feuer …) oder Monster-Zähne am Rand */
Motor.prototype._deko = function (loch, look) {
  var op = loch.optik, self = this;
  if (op.deko) { op.gruppe.remove(op.deko); op.deko.traverse(function (o) { if (o.geometry && o.geometry !== self._spriteGeo) o.geometry.dispose(); if (o.material) o.material.dispose(); }); op.deko = null; }
  var d = look.deko && L.dekoInfo ? L.dekoInfo(look.deko) : null;
  if (!d || d.id === 'keine') return;
  var gr = new T.Group(); gr.userData.art = d.id;
  if (d.id === 'zaehne') {
    var tex = this._leinwandTex('zahn', L.zahnLeinwand);
    var m = new T.Mesh(ringGeo(0.8, 1.003, 112, 14), new T.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.35, depthWrite: false, toneMapped: false }));
    m.rotation.x = -PI / 2; m.renderOrder = 3; gr.add(m);
  } else {
    gr.userData.bilder = [];
    for (var i = 0; i < d.n; i++) {
      var e = d.emo[i % d.emo.length];
      var sm = new T.SpriteMaterial({ map: this._leinwandTex('emo-' + e, function () { return L.emojiLeinwand(e); }), transparent: true, alphaTest: 0.25, depthWrite: false });
      var sp = new T.Sprite(sm); sp.renderOrder = 3; gr.add(sp); gr.userData.bilder.push(sp);
    }
  }
  op.deko = gr; op.gruppe.add(gr);
};
function dekoBewegen(loch, op, rs, zeit) {
  var g = op.deko, art = g.userData.art, b = (loch.look && loch.look.breite) || 0.04;
  if (art === 'zaehne') { g.scale.set(rs, rs, rs); g.position.y = op.rand.position.y * 1.3 + 0.005; return; }
  var bilder = g.userData.bilder, n = bilder.length, feuer = art === 'flammen', R = rs * (1 + b + (feuer ? 0.14 : 0.22)), gr = rs * (feuer ? 0.54 : 0.34);
  for (var i = 0; i < n; i++) {
    var a = i / n * PI * 2 + zeit * (feuer ? 0.25 : 0.55), sp = bilder[i];
    var hy = feuer ? gr * (0.85 + 0.3 * Math.sin(zeit * 11 + i * 1.7)) : gr;
    var hops = feuer ? 0 : Math.abs(Math.sin(zeit * 3 + i)) * rs * 0.05;
    sp.scale.set(gr, hy, 1); sp.position.set(Math.cos(a) * R, hy * 0.5 + hops, Math.sin(a) * R);
  }
}

/* Look des Lochs: nur der Rand ändert sich – das Loch selbst bleibt immer schwarz */
Motor.prototype.setzeLook = function (loch, look) {
  var op = loch.optik; look = look || {}; loch.look = look;
  var b = look.breite || 0.04;
  var muster = look.muster && look.muster !== 'einfach' && L.musterMalen ? look.muster : null, tex = null;
  if (muster) {
    var c1 = look.anim ? '#ffffff' : (look.css1 || '#111'), c2 = look.css2 || '#fff';
    tex = this._leinwandTex('muster-' + muster + c1 + c2, function () { var c = document.createElement('canvas'); c.width = 128; c.height = 64; L.musterMalen(c.getContext('2d', { willReadFrequently: true }), 128, 64, muster, c1, c2); return c; });
  }
  op.rand.geometry.dispose(); op.rand.geometry = ringGeo(1, 1 + b, 160, Math.max(6, Math.round(PI * (1 + b / 2) / b)));
  if (op.randMat.map !== tex) { op.randMat.map = tex; op.randMat.needsUpdate = true; }
  op.randMat.color.set(tex && !look.anim ? 0xffffff : (look.farbe != null ? look.farbe : 0x050505));
  this._deko(loch, look);
  if (look.schein != null) {
    if (!op.schein) {
      var g = new T.RingGeometry(1 + b * 0.5, 1.45, 96, 4), p = g.attributes.position, c = [];
      for (var i = 0; i < p.count; i++) { var r = Math.hypot(p.getX(i), p.getY(i)), a = Math.pow(Math.max(0, 1 - (r - 1) / 0.45), 2.2); c.push(a, a, a); }
      g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
      op.scheinMat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
      op.schein = new T.Mesh(g, op.scheinMat); op.schein.rotation.x = -PI / 2; op.schein.renderOrder = 2;
      op.gruppe.add(op.schein);
    }
    op.schein.visible = true; op.scheinMat.color.set(look.schein).multiplyScalar(look.scheinStark || 1);
  } else if (op.schein) op.schein.visible = false;
};
var _hsl = new T.Color();
function lookAnim(loch, zeit) {
  var lk = loch.look, op = loch.optik; if (!lk || !lk.anim) return;
  if (lk.anim === 'regenbogen') { op.randMat.color.setHSL((zeit * 0.18) % 1, 0.9, 0.55); if (op.schein) op.scheinMat.color.copy(op.randMat.color).multiplyScalar(0.8); }
  else if (lk.anim === 'lava') { var t = 0.5 + 0.5 * Math.sin(zeit * 3); op.randMat.color.setRGB(1, 0.25 + 0.35 * t, 0.02); if (op.schein) op.scheinMat.color.setRGB(0.9 + 0.1 * t, 0.3 * t + 0.1, 0); }
  else if (lk.anim === 'galaxie') { op.randMat.color.setHSL(0.7 + 0.12 * Math.sin(zeit * 1.3), 0.8, 0.6); if (op.schein) op.scheinMat.color.setHSL(0.75 + 0.1 * Math.sin(zeit * 0.9), 0.9, 0.45); }
  else if (lk.anim === 'puls') { var p2 = 0.6 + 0.4 * Math.sin(zeit * 4); if (op.schein) op.scheinMat.color.copy(_hsl.set(lk.schein)).multiplyScalar(p2); }
}

/* ---------- Körper an/aus ---------- */
Motor.prototype._koerper = function (o, art, k) {
  var w = this.physik;
  var bd = art === 'fest' ? R.RigidBodyDesc.fixed() : R.RigidBodyDesc.dynamic().setLinearDamping(0.6).setAngularDamping(0.5).setCanSleep(true);
  bd.setTranslation(o.x, o.y, o.z).setRotation({ x: o.q.x, y: o.q.y, z: o.q.z, w: o.q.w });
  var b = w.createRigidBody(bd), cd;
  var hx = Math.max(0.02, o.w / 2), hy = Math.max(0.02, o.h / 2), hz = Math.max(0.02, o.d / 2);
  var unrot = new T.Vector3(o.cx, o.cy, o.cz);
  if (o.typ.form === 'kugel') cd = R.ColliderDesc.ball(Math.max(0.03, (hx + hy + hz) / 3));
  else if (o.typ.form === 'zyl') cd = R.ColliderDesc.cylinder(hy, Math.max(0.03, Math.max(hx, hz) * 0.92));
  else cd = R.ColliderDesc.cuboid(hx, hy, hz);
  cd.setTranslation(unrot.x, unrot.y, unrot.z).setDensity(1).setFriction(0.7).setRestitution(0.08);
  cd.setCollisionGroups(art === 'fest' ? G_FEST : (k >= 0 ? G_NAH(k) : G_FERN));
  var c = w.createCollider(cd, b);
  o.body = b; o.col = c; o.art = art; o.loch = k;
  o.zustand = art === 'fest' ? 2 : 1;
  this.aktiv.push(o);
};
Motor.prototype._koerperWeg = function (o) {
  if (o.body) { this.physik.removeRigidBody(o.body); o.body = null; o.col = null; }
  var i = this.aktiv.indexOf(o); if (i >= 0) { this.aktiv[i] = this.aktiv[this.aktiv.length - 1]; this.aktiv.pop(); }
};

/* ---------- Instanz-Matrix setzen ---------- */
var _m4 = new T.Matrix4(), _p = new T.Vector3(), _s = new T.Vector3(), _q = new T.Quaternion(), _q2 = new T.Quaternion(), _e = new T.Euler(), _yAchse = new T.Vector3(0, 1, 0);
Motor.prototype._zeichne = function (o, extraQ) {
  _p.set(o.x, o.y, o.z); _s.set(o.s, o.s, o.s);
  if (extraQ) { _q.copy(extraQ).multiply(o.q); _m4.compose(_p, _q, _s); } else _m4.compose(_p, o.q, _s);
  o.m.set(_m4.elements);
};

/* ---------- Was ist zu sehen? Fein / schlicht / gar nicht ---------- */
var _frust = new T.Frustum(), _pv = new T.Matrix4(), _kugel = new T.Sphere(), _kpos = new T.Vector3();
Motor.prototype.sichtbarkeit = function () {
  var cam = this.kamera; cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  _pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _frust.setFromProjectionMatrix(_pv);
  _kpos.setFromMatrixPosition(cam.matrixWorld);
  var f = 1 / Math.tan(cam.fov * PI / 360), schwelle = this.lodSchwelle || 0.075, zaehl = 0, fein = 0;
  for (var a = 0; a < this.lagen.length; a++) {
    var lg = this.lagen[a], mf = lg.fein, mg = lg.grob, nf = 0, ng = 0;
    var af = mf.instanceMatrix.array, ag = mg.instanceMatrix.array, cf = mf.instanceColor.array, cg = mg.instanceColor.array;
    for (var i = 0; i < lg.liste.length; i++) {
      var o = lg.liste[i]; if (o.zustand === 4) continue;
      _kugel.center.set(o.x, o.y + o.h * 0.5, o.z); _kugel.radius = o.kugelR + o.h * 0.5;
      if (!_frust.intersectsSphere(_kugel)) continue;
      var dist = Math.max(0.1, _kugel.center.distanceTo(_kpos)), gr = o.kugelR / dist * f;
      if (gr < 0.006) continue;
      if (gr > schwelle) { af.set(o.m, nf * 16); cf[nf * 3] = o.farbe[0]; cf[nf * 3 + 1] = o.farbe[1]; cf[nf * 3 + 2] = o.farbe[2]; nf++; }
      else { ag.set(o.m, ng * 16); cg[ng * 3] = o.farbe[0]; cg[ng * 3 + 1] = o.farbe[1]; cg[ng * 3 + 2] = o.farbe[2]; ng++; }
    }
    mf.count = nf; mg.count = ng; zaehl += nf + ng; fein += nf;
    if (nf) { mf.instanceMatrix.clearUpdateRanges(); mf.instanceMatrix.addUpdateRange(0, nf * 16); mf.instanceMatrix.needsUpdate = true; mf.instanceColor.clearUpdateRanges(); mf.instanceColor.addUpdateRange(0, nf * 3); mf.instanceColor.needsUpdate = true; }
    if (ng) { mg.instanceMatrix.clearUpdateRanges(); mg.instanceMatrix.addUpdateRange(0, ng * 16); mg.instanceMatrix.needsUpdate = true; mg.instanceColor.clearUpdateRanges(); mg.instanceColor.addUpdateRange(0, ng * 3); mg.instanceColor.needsUpdate = true; }
  }
  this.sichtbar = zaehl; this.sichtbarFein = fein;
};

/* ---------- Fressen ---------- */
Motor.prototype._gefressen = function (o, loch) {
  if (o.zustand === 4) return;
  if (o.body) this._koerperWeg(o);
  this._indexRaus(o);
  o.zustand = 4;
  this.restWert -= o.wert; this.anzahlGefressen++;
  if (loch && loch.aktiv && !o.extra) { var an = Math.min(1, (o.groesse || 1) / (2 * loch.rSicht)); this.funken(loch.x, loch.z, loch.rSicht, 3 + Math.round(an * 10)); }
  if (this.onGefressen) this.onGefressen(o, loch);
};

/* ---------- Schluck-Funken: bunte Funken sprühen aus dem Loch, wenn etwas hineinfällt ----------
   Ein fester Vorrat Punkte (kein Neuanlegen), eigene kleine Shader-Hülle für Größe + Ausblenden je Funke. */
var FUNKEN_N = 260, FUNKEN_FARBEN = [[1, 0.84, 0.25], [1, 0.42, 0.72], [0.35, 0.86, 1], [0.55, 1, 0.5], [1, 1, 1], [1, 0.62, 0.2]];
/* Andere Sorten aus demselben Vorrat: Staub (grau, langsam, quillt auf) und Glassplitter (hellblau, flink) */
var FUNKEN_ART = {
  staub: { farben: [[0.8, 0.76, 0.7], [0.68, 0.65, 0.6], [0.9, 0.87, 0.82], [0.6, 0.58, 0.55]], weit: [0.5, 1.1], hoch: [0.6, 1.2], g: 0.9, leben: [1.2, 0.8], gr: [0.9, 0.7], wachs: 1, bremse: 1.6, alpha: 0.75 },
  glas: { farben: [[0.72, 0.9, 1], [1, 1, 1], [0.55, 0.8, 1], [0.85, 0.95, 1]], weit: [1.8, 2.2], hoch: [2.4, 2.8], g: 9, leben: [0.55, 0.35], gr: [0.22, 0.18], wachs: 0, bremse: 0, alpha: 1 },
  /* ✨ Spuren aus der Werkstatt: ein Schweif hinter dem fahrenden Loch */
  spur_funken: { farben: [[1, 0.84, 0.25], [1, 0.55, 0.12], [1, 0.95, 0.66]], weit: [0.3, 0.5], hoch: [1.2, 1.2], g: 5, leben: [0.4, 0.3], gr: [0.32, 0.2], wachs: 0, bremse: 0.6, alpha: 1 },
  spur_sterne: { farben: [[1, 0.97, 0.76], [1, 0.88, 0.29], [1, 1, 1]], weit: [0.1, 0.2], hoch: [0.4, 0.6], g: -0.6, leben: [0.7, 0.5], gr: [0.34, 0.24], wachs: 0, bremse: 1.2, alpha: 1 },
  spur_herzen: { farben: [[1, 0.37, 0.69], [1, 0.6, 0.84], [1, 0.23, 0.42]], weit: [0.1, 0.2], hoch: [0.5, 0.6], g: -0.5, leben: [0.8, 0.5], gr: [0.4, 0.25], wachs: 0, bremse: 1.4, alpha: 0.95 },
  spur_blasen: { farben: [[0.75, 0.94, 1], [0.9, 0.98, 1], [0.62, 0.85, 1]], weit: [0.1, 0.25], hoch: [0.3, 0.5], g: -0.8, leben: [1, 0.6], gr: [0.3, 0.3], wachs: 1, bremse: 1.5, alpha: 0.6 },
  spur_schnee: { farben: [[1, 1, 1], [0.87, 0.95, 1], [0.78, 0.9, 1]], weit: [0.4, 0.4], hoch: [0.8, 0.8], g: 0.8, leben: [0.9, 0.5], gr: [0.26, 0.16], wachs: 0, bremse: 1.8, alpha: 0.95 },
  spur_regenbogen: { farben: [[1, 0.3, 0.3], [1, 0.85, 0.3], [0.29, 0.87, 0.5], [0.38, 0.65, 0.98], [0.75, 0.52, 0.99]], weit: [0.05, 0.1], hoch: [0.1, 0.15], g: 0, leben: [0.9, 0.3], gr: [0.45, 0.15], wachs: 0, bremse: 2, alpha: 0.9 },
  spur_gold: { farben: [[1, 0.95, 0.66], [1, 0.84, 0.29], [0.88, 0.66, 0]], weit: [0.2, 0.4], hoch: [1.4, 1.2], g: 3.5, leben: [0.6, 0.4], gr: [0.3, 0.2], wachs: 0, bremse: 0.4, alpha: 1 }
};
Motor.prototype._funkenBauen = function () {
  var n = FUNKEN_N, geo = new T.BufferGeometry(), pos = new Float32Array(n * 3), farbe = new Float32Array(n * 4), gr = new Float32Array(n);
  for (var i = 0; i < n; i++) pos[i * 3 + 1] = -9999;
  geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('farbe', new T.BufferAttribute(farbe, 4)); geo.setAttribute('gr', new T.BufferAttribute(gr, 1));
  var mat = new T.ShaderMaterial({
    uniforms: { map: { value: wetterBild('funke') }, uSkala: { value: 400 } },
    vertexShader: 'attribute vec4 farbe; attribute float gr; varying vec4 vF; uniform float uSkala;\nvoid main() { vF = farbe; vec4 mv = modelViewMatrix * vec4( position, 1.0 ); gl_PointSize = gr * uSkala / max( 0.1, -mv.z ); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform sampler2D map; varying vec4 vF;\nvoid main() { vec4 t = texture2D( map, gl_PointCoord ); float a = t.a * vF.a; if ( a < 0.02 ) discard; gl_FragColor = vec4( mix( vF.rgb * 0.92, vec3( 1.0 ), t.r * t.a * 0.12 ), a ); }',
    transparent: true, depthWrite: false
  });
  var pts = new T.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 6; this.szene.add(pts);
  this._funken = { pts: pts, v: new Float32Array(n * 3), leben: new Float32Array(n), max: new Float32Array(n), gr0: new Float32Array(n), g: new Float32Array(n),
    wachs: new Float32Array(n), bremse: new Float32Array(n), alpha: new Float32Array(n), i: 0, t0: performance.now(), rest: 0 };
};
/* art: nichts = bunte Funken, 'staub' = graue Staubwolke, 'glas' = Glassplitter. hoehe = Starthöhe (für Splitter oben am Turm) */
Motor.prototype.funken = function (x, z, r, anzahl, art, hoehe) {
  if (!this.szene || this.qualitaet === 'aus') return;
  if (this.qualitaet !== 'schoen') anzahl = Math.ceil(anzahl / 2);        // „Schnell“: halb so viele Funken
  if (!this._funken || this._funken.pts.parent !== this.szene) this._funkenBauen();
  var F = this._funken, A = F.pts.geometry.attributes, p = A.position.array, fa = A.farbe.array, gr = A.gr.array, Z = art ? FUNKEN_ART[art] : null;
  for (var j = 0; j < anzahl; j++) {
    var i = F.i; F.i = (F.i + 1) % FUNKEN_N; var k = i * 3;
    var a = Math.random() * PI * 2, d = r * (0.3 + Math.random() * 0.6), sp = r * (Z ? Z.weit[0] + Math.random() * Z.weit[1] : 1.6 + Math.random() * 1.8);
    if (Z === FUNKEN_ART.staub) d = r * (0.85 + Math.random() * 0.3);      // Staub quillt am Rand hoch
    p[k] = x + Math.cos(a) * d; p[k + 1] = (hoehe || 0) + 0.05; p[k + 2] = z + Math.sin(a) * d;
    F.v[k] = Math.cos(a) * sp; F.v[k + 1] = r * (Z ? Z.hoch[0] + Math.random() * Z.hoch[1] : 2.6 + Math.random() * 2.6); F.v[k + 2] = Math.sin(a) * sp;
    F.g[i] = r * (Z ? Z.g : 9); var m = Z ? Z.leben[0] + Math.random() * Z.leben[1] : 0.5 + Math.random() * 0.35; F.leben[i] = m; F.max[i] = m;
    var fl = Z ? Z.farben : FUNKEN_FARBEN, c = fl[Math.floor(Math.random() * fl.length)];
    fa[i * 4] = c[0]; fa[i * 4 + 1] = c[1]; fa[i * 4 + 2] = c[2]; fa[i * 4 + 3] = Z ? Z.alpha : 1;
    F.gr0[i] = r * (Z ? Z.gr[0] + Math.random() * Z.gr[1] : 0.5 + Math.random() * 0.4); gr[i] = F.gr0[i];
    F.wachs[i] = Z ? Z.wachs : 0; F.bremse[i] = Z ? Z.bremse : 0; F.alpha[i] = Z ? Z.alpha : 1;
  }
  F.rest = 2;
};
Motor.prototype._funkenSchritt = function () {
  var F = this._funken, jetzt = performance.now(), dt = Math.min(0.1, (jetzt - F.t0) / 1000); F.t0 = jetzt;
  if (F.rest <= 0) return; F.rest -= dt;
  var A = F.pts.geometry.attributes, p = A.position.array, fa = A.farbe.array, gr = A.gr.array;
  for (var i = 0; i < FUNKEN_N; i++) {
    if (F.leben[i] <= 0) continue;
    var k = i * 3; F.leben[i] -= dt;
    if (F.leben[i] <= 0) { p[k + 1] = -9999; fa[i * 4 + 3] = 0; continue; }
    F.v[k + 1] -= F.g[i] * dt;
    if (F.bremse[i]) { var br = Math.max(0, 1 - F.bremse[i] * dt); F.v[k] *= br; F.v[k + 2] *= br; F.v[k + 1] *= br; }
    p[k] += F.v[k] * dt; p[k + 1] = Math.max(0.03, p[k + 1] + F.v[k + 1] * dt); p[k + 2] += F.v[k + 2] * dt;
    var f = F.leben[i] / F.max[i];
    fa[i * 4 + 3] = Math.min(F.alpha[i] || 1, f * 2.2); gr[i] = F.gr0[i] * (F.wachs[i] ? 1.7 - 0.7 * f : 0.55 + 0.45 * f);
  }
  A.position.needsUpdate = true; A.farbe.needsUpdate = true; A.gr.needsUpdate = true;
  F.pts.material.uniforms.uSkala.value = this.renderer.domElement.height / (2 * Math.tan(this.kamera.fov * PI / 360));
};

/* ---------- Ein Schritt ---------- */
Motor.prototype.schritt = function (dt, gHaupt) {
  if (!this.physik) return;
  var self = this, w = this.physik, i, j, o, loch;
  this.zeit += dt;
  var ls = this.loecher;
  // Ringe nachziehen
  for (i = 0; i < ls.length; i++) {
    loch = ls[i];
    if (!loch.aktiv) { loch.ringBody.setTranslation({ x: loch.x, y: -9999, z: loch.z }, true); loch._weg = true; continue; }
    if (Math.abs(loch.rSicht - loch.ringR) / loch.ringR > 0.015) this._ringBauen(loch);
    // normal: echt bewegen (die Wand schiebt halb Gefallenes mit, statt es herauszuschleudern); nach Sprüngen: versetzen
    var alt = loch.ringBody.translation();
    if (loch._weg || Math.hypot(alt.x - loch.x, alt.z - loch.z) > loch.rSicht * 1.5 + 2) { loch.ringBody.setTranslation({ x: loch.x, y: 0, z: loch.z }, true); loch._weg = false; }
    else loch.ringBody.setNextKinematicTranslation({ x: loch.x, y: 0, z: loch.z });
  }
  // ✨ Spur aus der Werkstatt: solange ein Loch fährt, glitzert ein Schweif hinter ihm
  for (i = 0; i < ls.length; i++) {
    loch = ls[i]; var spur = loch.look && loch.look.spur, spA = spur && spur !== 'keine' ? FUNKEN_ART['spur_' + spur] : null;
    var sx = loch._sx == null ? loch.x : loch._sx, sz = loch._sz == null ? loch.z : loch._sz; loch._sx = loch.x; loch._sz = loch.z;
    if (!spA || !loch.aktiv || dt <= 0) continue;
    var svx = (loch.x - sx) / dt, svz = (loch.z - sz) / dt, sv = Math.hypot(svx, svz), sr = loch.rSicht;
    if (sv < sr * 0.4 || sv > sr * 40 + 60) continue;                      // steht still – oder ist gerade gesprungen
    loch._spur = (loch._spur || 0) + dt * Math.min(1, sv / (sr * 3)) * 18;
    while (loch._spur >= 1) { loch._spur -= 1; this.funken(loch.x - svx / sv * sr * 0.85, loch.z - svz / sv * sr * 0.85, sr * 0.5, 1, 'spur_' + spur); }
  }
  // schwereF: 🪶 Mond-Schwerkraft (Würze) – alles fällt und kippt wie in Zeitlupe
  var schwer = Math.max(18, Math.min(420, gHaupt || 20)) * (this.schwereF || 1);
  w.gravity = { x: 0, y: -schwer, z: 0 };
  // Extras drehen sich und schweben leicht
  for (i = this.dreher.length - 1; i >= 0; i--) {
    o = this.dreher[i];
    if (o.zustand === 4) { this.dreher.splice(i, 1); continue; }
    if (o.zustand !== 0) continue;
    o.q.setFromAxisAngle(_yAchse, this.zeit * 2.2 + o.id);
    o.y = o.h * (0.12 + 0.08 * Math.sin(this.zeit * 3 + o.id));
    this._zeichne(o);
  }

  // 1) ruhende Dinge nahe an Löchern wecken
  for (i = 0; i < ls.length; i++) {
    loch = ls[i]; if (!loch.aktiv) continue;
    var r = loch.rSicht, rand = Math.max(0.6 * r, 0.8), sogR = r * (1.35 + 0.25 * loch.sog);
    this.suche(loch.x, loch.z, r + rand + 4, function (o) {
      if (o.zustand !== 0) return;
      var dx = o.x - loch.x, dz = o.z - loch.z, d = Math.hypot(dx, dz);
      if (d - o.rad > r + rand) return;
      if (o.groesse < 0.22 * r) {               // Krümel: ohne Physik einsaugen
        if (d < r - o.rad * 0.3) { self._indexRaus(o); o.zustand = 3; o.loch = loch.k; o.fvy = 0; o.fdreh = (Math.random() - 0.5) * 6; self.aktiv.push(o); }
        else if (d < sogR) {
          var zug = Math.min(d, dt * r * (1.2 + 0.6 * loch.sog) * (1 - d / sogR + 0.25));
          self._indexRaus(o); o.x -= dx / d * zug; o.z -= dz / d * zug; self._indexRein(o); self._zeichne(o);
        }
        return;
      }
      if (o.minBreite < 2 * r * 0.97) { self._indexRaus(o); self._koerper(o, 'dyn', loch.k); }
      else { self._indexRaus(o); self._koerper(o, 'fest', -1); }
    });
  }

  // 2) aktive Dinge pflegen
  var wach = [];
  for (j = this.aktiv.length - 1; j >= 0; j--) {
    o = this.aktiv[j];
    if (o.zustand === 3) { // fällt als Krümel
      loch = ls[o.loch];
      o.fvy -= schwer * dt; o.y += o.fvy * dt;
      if (loch) { o.x += (loch.x - o.x) * Math.min(1, dt * 4); o.z += (loch.z - o.z) * Math.min(1, dt * 4); }
      _e.set(o.fdreh * self.zeit * 0.5, 0, o.fdreh * self.zeit * 0.3); _q2.setFromEuler(_e);
      self._zeichne(o, _q2);
      if (o.y < -(o.h + 0.6 * (loch ? loch.rSicht : 1))) { this.aktiv.splice(j, 1); o.zustand = 0; this._gefressen(o, loch); }
      continue;
    }
    if (!o.body) continue;
    var t = o.body.translation();
    o.x = t.x; o.y = t.y; o.z = t.z;
    var naechst = -1, nd = 1e9;
    for (i = 0; i < ls.length; i++) { loch = ls[i]; if (!loch.aktiv) continue; var dd = Math.hypot(o.x - loch.x, o.z - loch.z) - o.rad - loch.rSicht; if (dd < nd) { nd = dd; naechst = i; } }
    // gefressen?
    if (o.art === 'dyn' && o.y < -(o.kugelR + 0.05)) { this._gefressen(o, ls[o.loch >= 0 ? o.loch : (naechst >= 0 ? naechst : 0)]); continue; }
    if (o.y < -2000) { this._gefressen(o, ls[0]); continue; }
    var nahLoch = naechst >= 0 ? ls[naechst] : null, randN = nahLoch ? Math.max(0.6 * nahLoch.rSicht, 0.8) : 0;
    if (o.art === 'fest') {
      if (!nahLoch || nd > randN * 1.5 + 2) { this._koerperWeg(o); o.zustand = 0; this._indexRein(o); this._zeichne(o); continue; }
      if (o.minBreite < 2 * nahLoch.rSicht * 0.97) { this._koerperWeg(o); this._koerper(o, 'dyn', naechst); continue; }
      // zu groß: wackeln, wenn das Loch darunter ist
      var dm = Math.hypot(o.x - nahLoch.x, o.z - nahLoch.z);
      if (dm < nahLoch.rSicht + o.rad * 0.8) { _e.set(Math.sin(this.zeit * 31 + o.id) * 0.02, 0, Math.cos(this.zeit * 27 + o.id) * 0.02); _q2.setFromEuler(_e); this._zeichne(o, _q2); o.wackelt = true; }
      else if (o.wackelt) { o.wackelt = false; this._zeichne(o); }
      continue;
    }
    // dynamisch
    var rq = o.body.rotation(); o.q.set(rq.x, rq.y, rq.z, rq.w);
    this._zeichne(o);
    var zielK = nahLoch && nd < randN * 1.2 + 1 ? naechst : -1;
    if (zielK !== o.loch && o.y > -0.05) { o.loch = zielK; o.col.setCollisionGroups(zielK >= 0 ? G_NAH(zielK) : G_FERN); }
    if (zielK >= 0) {
      loch = ls[zielK];
      var ddx = loch.x - o.x, ddz = loch.z - o.z, dist = Math.hypot(ddx, ddz), sr = loch.rSicht * (1.15 + 0.2 * loch.sog) + o.rad * 0.5;
      if (dist < sr && o.y > -o.h) {
        var m = o.body.mass(), staerke = m * Math.max(18, gHaupt || 20) * 0.32 * (0.6 + 0.4 * loch.sog) * (1 - dist / sr) * dt * Math.sqrt(this.schwereF || 1);
        o.body.applyImpulse({ x: ddx / (dist + 1e-6) * staerke, y: 0, z: ddz / (dist + 1e-6) * staerke }, true);
      }
      if (dist < loch.rSicht + o.rad + 0.5 && (loch.vx || loch.vz)) wach.push(o);
    } else if (o.body.isSleeping() && (!nahLoch || nd > randN * 1.5 + 2)) {
      // weit weg und ruhig: wieder einfrieren
      this._koerperWeg(o); o.zustand = 0; o.loch = -1;
      o.y = Math.max(0, o.y);
      // über den Rand geschubst? Zurück an den Rand, damit man es noch fressen kann
      var gx = this.welt.groesse[0] / 2 - o.rad * 0.5 - 0.5, gz = this.welt.groesse[1] / 2 - o.rad * 0.5 - 0.5;
      if (Math.abs(o.x) > gx + o.rad * 0.5 || Math.abs(o.z) > gz + o.rad * 0.5) { o.x = Math.max(-gx, Math.min(gx, o.x)); o.z = Math.max(-gz, Math.min(gz, o.z)); }
      this._indexRein(o); this._zeichne(o);
    }
  }
  for (j = 0; j < wach.length; j++) wach[j].body.wakeUp();
  // feste Schrittweite: bei langsamen Geräten mehrere kleine Schritte, damit nichts in Zeitlupe fällt
  this._physRest = (this._physRest || 0) + dt;
  var n = 0;
  while (this._physRest >= 1 / 60 && n < 3) { w.step(); this._physRest -= 1 / 60; n++; }
  if (n === 3) this._physRest = 0;

  // Loch-Optik
  for (i = 0; i < ls.length; i++) {
    loch = ls[i]; var op = loch.optik, rs = loch.rSicht;
    op.gruppe.visible = loch.aktiv;
    op.gruppe.position.set(loch.x, 0, loch.z);
    op.schlund.scale.set(rs, rs * 2.6, rs); op.boden.scale.set(rs, rs, rs); op.boden.position.y = -rs * 2.6 + 0.01;
    op.rand.scale.set(rs, rs, rs); op.rand.position.y = Math.max(0.01, rs * 0.004);
    if (op.schein) { op.schein.scale.set(rs, rs, rs); op.schein.position.y = op.rand.position.y * 0.9; }
    if (op.deko) dekoBewegen(loch, op, rs, this.zeit);
    lookAnim(loch, this.zeit);
    this.U.uLoch.value[i].set(loch.x, loch.z, rs, loch.aktiv ? 1 : 0);
  }
  this.U.uTiefe.value = Math.max(0.5, (ls[0] ? ls[0].rSicht : 1) * 2.2);
};

/* ---------- Kamera ---------- */
Motor.prototype.kameraFolgen = function (loch, dt, zoom) {
  var cam = this.kamera, asp = cam.aspect;
  var rs = loch.rSicht;
  var hoehe = (rs * 8.5 + 7) * (asp < 1 ? 1.35 / Math.max(0.55, asp) * 0.75 : 1) * (zoom || 1);
  var vz = (this.kamVersatz || 0) * hoehe;                              // Werkstatt: Loch weiter oben im Bild
  var ng = this.kamNeigung || 0;                                         // 0 = eher von oben (Standard), 1 = flacher Blick nach vorn (z. B. auf den Rutsch-Berg)
  var zielX = loch.x, zielZ = loch.z + hoehe * (0.5 + 0.45 * ng) + vz, zielY = hoehe * (1 - 0.3 * ng);   // eher von oben: Großes verdeckt weniger
  var f = this._kamF ? Math.min(1, dt * 3.2) : 1; this._kamF = true;
  cam.position.x += (zielX - cam.position.x) * f; cam.position.y += (zielY - cam.position.y) * f; cam.position.z += (zielZ - cam.position.z) * f;
  if (this.ruetteln > 0) { cam.position.x += (Math.random() - 0.5) * this.ruetteln; cam.position.y += (Math.random() - 0.5) * this.ruetteln; this.ruetteln *= 0.88; if (this.ruetteln < 0.01) this.ruetteln = 0; }
  this._blick = this._blick || new T.Vector3(loch.x, 0, loch.z);
  this._blick.x += (loch.x - this._blick.x) * f; this._blick.z += (loch.z + vz - this.blickZ(loch, hoehe) - hoehe * 0.45 * ng - this._blick.z) * f;
  this._blickY = (this._blickY || 0) * (1 - f);                          // nach einer Film-Fahrt sanft wieder auf den Boden schauen
  cam.lookAt(this._blick.x, this._blickY, this._blick.z);
  // Menüs: das Loch soll genau im freien Fleck (z. B. „Schaufenster“) stehen – Versatz nachregeln, bis es passt
  if (this.kamZielY != null) {
    cam.updateMatrixWorld(); this._kamP = (this._kamP || new T.Vector3()).set(loch.x, 0, loch.z).project(cam);
    var py = (1 - this._kamP.y) / 2;
    this.kamVersatz = Math.max(-0.8, Math.min(1.6, (this.kamVersatz || 0) + (py - this.kamZielY) * Math.min(1, dt * 2.5)));
  }
  this.U.uKam.value.copy(cam.position); this.U.uSicht.value.set(loch.x, loch.z, rs * 1.7 + 1.5, loch.aktiv ? 1 : 0);
  cam.far = hoehe * (12 + 8 * ng) + 400; cam.near = Math.max(0.05, hoehe * 0.02); cam.updateProjectionMatrix();
  var fog = this.szene.fog; fog.near = hoehe * (1.6 + 1.4 * ng); fog.far = hoehe * (4.8 + 5 * ng) + 120 * ng;
  // Sonne folgt
  var s = this.sonne, sh = s.shadow.camera, ausd = hoehe * 1.5;
  s.position.set(this._blick.x - hoehe * 0.6, hoehe * 1.6, this._blick.z + hoehe * 0.35);
  s.target.position.set(this._blick.x, 0, this._blick.z - hoehe * 0.2);
  sh.left = -ausd; sh.right = ausd; sh.top = ausd; sh.bottom = -ausd; sh.near = 1; sh.far = hoehe * 4; sh.updateProjectionMatrix();
};
Motor.prototype.blickZ = function (loch, hoehe) { return hoehe * 0.08; };
/* 🎬 Film-Kamera (Große Sause): fährt weich zu (px,py,pz) und schaut auf (bx,by,bz) – z. B. seitlich auf einen sinkenden Turm.
   Danach übernimmt kameraFolgen() wieder und gleitet von selbst zurück. */
var _filmV = new T.Vector3();
Motor.prototype.kameraFilm = function (px, py, pz, bx, by, bz, dt, tempo) {
  var cam = this.kamera, f = Math.min(1, dt * (tempo || 2.2));
  cam.position.x += (px - cam.position.x) * f; cam.position.y += (py - cam.position.y) * f; cam.position.z += (pz - cam.position.z) * f;
  if (this.ruetteln > 0) { cam.position.x += (Math.random() - 0.5) * this.ruetteln; cam.position.y += (Math.random() - 0.5) * this.ruetteln; this.ruetteln *= 0.9; if (this.ruetteln < 0.01) this.ruetteln = 0; }
  this._blick = this._blick || new T.Vector3(bx, 0, bz);
  this._blick.x += (bx - this._blick.x) * f; this._blick.z += (bz - this._blick.z) * f; this._blickY = (this._blickY || 0) + (by - (this._blickY || 0)) * f;
  cam.lookAt(this._blick.x, this._blickY, this._blick.z);
  var d = Math.max(5, cam.position.distanceTo(_filmV.set(this._blick.x, this._blickY, this._blick.z)));
  this.U.uKam.value.copy(cam.position); this.U.uSicht.value.w = 0;      // nichts durchsichtig machen – der Turm soll ganz zu sehen sein
  cam.far = d * 14 + 600; cam.near = Math.max(0.05, d * 0.01); cam.updateProjectionMatrix();
  var fog = this.szene.fog; fog.near = d * 1.5; fog.far = d * 5;
  var s = this.sonne, sh = s.shadow.camera, ausd = d * 1.2;
  s.position.set(this._blick.x - d * 0.6, d * 1.6, this._blick.z + d * 0.35);
  s.target.position.set(this._blick.x, 0, this._blick.z);
  sh.left = -ausd; sh.right = ausd; sh.top = ausd; sh.bottom = -ausd; sh.near = 1; sh.far = d * 4; sh.updateProjectionMatrix();
};

Motor.prototype.rendern = function () {
  if (!this.renderer) return;
  if (this.lagen && this.lagen.length) this.sichtbarkeit();
  if (this._wetter) this._wetterSchritt();
  if (this._funken) this._funkenSchritt();
  this.renderer.render(this.szene, this.kamera);
};

/* ---------- Wetter & Stimmung: Schnee, Blätter, Glühwürmchen, Seifenblasen, Funkeln …
   Ein Schwarm Punkte in einer Kiste um die Kamera; die Punkte bleiben in der Welt stehen und
   werden am Kistenrand nur „umgeklappt“ – billig (ein paar Hundert Punkte), kein eigener Takt nötig. */
var _bilder = {};
function wetterBild(art) {
  if (_bilder[art]) return _bilder[art];
  var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d', { willReadFrequently: true }), gr;
  if (art === 'blatt') {
    g.translate(32, 32); g.rotate(0.6); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, 13, 24, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -22); g.lineTo(0, 26); g.stroke();
  } else if (art === 'blase') {
    gr = g.createRadialGradient(32, 32, 8, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,0.18)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.4)'); gr.addColorStop(0.86, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(90,110,150,0.45)'; g.lineWidth = 2; g.beginPath(); g.arc(32, 32, 27, 0, Math.PI * 2); g.stroke();
    g.fillStyle = 'rgba(255,255,255,1)'; g.beginPath(); g.ellipse(22, 20, 8, 4.5, -0.7, 0, Math.PI * 2); g.fill();
  } else if (art === 'funke') {
    gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.moveTo(32, 2); g.lineTo(35, 29); g.lineTo(62, 32); g.lineTo(35, 35); g.lineTo(32, 62); g.lineTo(29, 35); g.lineTo(2, 32); g.lineTo(29, 29); g.closePath(); g.fill();
  } else if (art === 'streusel') {
    g.fillStyle = '#fff'; g.translate(32, 32); g.rotate(0.8); g.beginPath(); g.roundRect ? g.roundRect(-7, -22, 14, 44, 7) : g.rect(-7, -22, 14, 44); g.fill();
  } else if (art === 'flocke') {   // Schneeflocke: weiß mit zartem blaugrauem Rand, damit man sie auch vor Schnee sieht
    gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.72, 'rgba(150,170,205,0.32)'); gr.addColorStop(1, 'rgba(150,170,205,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2); g.fill();
  } else {   // Samen: weicher runder Punkt
    gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2); g.fill();
  }
  var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; _bilder[art] = t; return t;
}
/* n: Anzahl · gr: Größe (× Kamerahöhe) · fall: Tempo nach unten (−: steigt) · wind: Seitwärts-Schaukeln · bild · farben · leuchten: hell addiert · blink */
var WETTER = {
  schnee: { n: 380, gr: 0.021, fall: 0.07, wind: 0.6, bild: 'flocke', farben: [0xffffff, 0xf1f6ff, 0xe3eeff], tief: 0.6 },
  blaetter: { n: 120, gr: 0.03, fall: 0.06, wind: 1.4, bild: 'blatt', farben: [0xe8590c, 0xf59f00, 0xd9480f, 0xfab005, 0xa0522d], dreh: true },
  gluehwuermchen: { n: 120, gr: 0.03, fall: 0, wind: 0.5, bild: 'funke', farben: [0xfff3a0, 0xd8ff8a, 0xffe066], leuchten: true, blink: true, tief: 0.35 },
  pusteblume: { n: 60, gr: 0.011, fall: 0.012, wind: 1.2, bild: 'samen', farben: [0xffffff, 0xfffbe8] },
  blasen: { n: 60, gr: 0.04, fall: -0.03, wind: 0.8, bild: 'blase', farben: [0x8fe3ff, 0xff9fe6, 0xfff08a, 0xa8f5a0, 0xc9b5ff] },
  funkeln: { n: 140, gr: 0.024, fall: -0.008, wind: 0.3, bild: 'funke', farben: [0xffffff, 0xc4b5fd, 0x93c5fd, 0xfde68a], leuchten: true, blink: true },
  goldstaub: { n: 150, gr: 0.022, fall: 0.012, wind: 0.4, bild: 'funke', farben: [0xffe9a8, 0xffd36b, 0xfff6d8, 0xd9b8ff], leuchten: true, blink: true },
  streusel: { n: 110, gr: 0.016, fall: 0.06, wind: 0.8, bild: 'streusel', farben: [0xff6b9a, 0x4dabf7, 0xffd43b, 0x69db7c, 0xb197fc, 0xffffff], dreh: true }
};
L.WETTER = WETTER;
Motor.prototype.setzeWetter = function (art) {
  if (this._wetter) { this.szene.remove(this._wetter.pts); this._wetter.pts.geometry.dispose(); this._wetter.pts.material.dispose(); this._wetter = null; }
  var W = art && WETTER[art]; if (!W) return;
  var n = Math.round(W.n * (this.qualitaet === 'schoen' ? 1 : 0.55)), u = new Float32Array(n * 3), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), basis = new Float32Array(n * 3), ph = new Float32Array(n);
  var c = new T.Color();
  for (var i = 0; i < n; i++) {
    u[i * 3] = Math.random(); u[i * 3 + 1] = Math.random(); u[i * 3 + 2] = Math.random(); ph[i] = Math.random() * 100;
    c.set(W.farben[i % W.farben.length]); basis[i * 3] = c.r; basis[i * 3 + 1] = c.g; basis[i * 3 + 2] = c.b;
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  var geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 3));
  var mat = new T.PointsMaterial({ map: wetterBild(W.bild), size: 1, sizeAttenuation: true, transparent: true, depthWrite: false, vertexColors: true, fog: !W.leuchten,
    blending: W.leuchten ? T.AdditiveBlending : T.NormalBlending, alphaTest: W.leuchten ? 0 : 0.02 });
  var pts = new T.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5;
  this.szene.add(pts);
  this._wetter = { W: W, pts: pts, u: u, ph: ph, basis: basis, n: n, t0: performance.now(), zeit: 0 };
};
Motor.prototype._wetterSchritt = function () {
  var w = this._wetter, W = w.W, jetzt = performance.now(), dt = Math.min(0.1, (jetzt - w.t0) / 1000); w.t0 = jetzt; w.zeit += dt;
  var cam = this.kamera, b = this._blick || { x: 0, z: 0 };
  var hoehe = Math.max(4, cam.position.y), sx = hoehe * 1.5, sz = hoehe * 1.9, sy = hoehe * (W.tief || 0.85);
  var cx = (b.x + cam.position.x) / 2, cz = (b.z + cam.position.z) / 2 - hoehe * 0.15;
  w.pts.material.size = hoehe * W.gr;
  var u = w.u, p = w.pts.geometry.attributes.position.array, col = w.pts.geometry.attributes.color.array, t = w.zeit, i, k;
  var fall = W.fall * dt * 2.5, wind = W.wind;
  for (i = 0; i < w.n; i++) {
    k = i * 3; var ph = w.ph[i];
    u[k + 1] -= fall * (0.7 + (ph % 1) * 0.6);
    if (W.fall === 0) { u[k] += Math.sin(t * 0.7 + ph) * dt * 0.004; u[k + 2] += Math.cos(t * 0.6 + ph * 1.3) * dt * 0.004; u[k + 1] = 0.25 + 0.2 * Math.sin(t * 0.5 + ph); }
    var swx = Math.sin(t * (0.8 + (ph % 0.7)) + ph) * wind * 0.01, swz = Math.cos(t * (0.6 + (ph % 0.5)) + ph * 1.7) * wind * 0.008;
    var fx = u[k] + swx - cx / sx + 0.5, fz = u[k + 2] + swz - cz / sz + 0.5, fy = u[k + 1];
    p[k] = cx + sx * (fx - Math.floor(fx) - 0.5);
    p[k + 1] = sy * (fy - Math.floor(fy));
    p[k + 2] = cz + sz * (fz - Math.floor(fz) - 0.5);
    if (W.blink) { var hell = 0.35 + 0.65 * Math.max(0, Math.sin(t * (1.5 + (ph % 1.3)) + ph)); col[k] = w.basis[k] * hell; col[k + 1] = w.basis[k + 1] * hell; col[k + 2] = w.basis[k + 2] * hell; }
  }
  w.pts.geometry.attributes.position.needsUpdate = true;
  if (W.blink) w.pts.geometry.attributes.color.needsUpdate = true;
};

Motor.prototype.zerstoeren = function () {
  this.leeren();
  if (this.renderer) { this.renderer.dispose(); if (this.renderer.domElement.parentNode) this.renderer.domElement.parentNode.removeChild(this.renderer.domElement); this.renderer.forceContextLoss && this.renderer.forceContextLoss(); }
  this.renderer = null;
};

/* Bildschirmpunkt → Bodenpunkt */
var _ray = new T.Raycaster(), _ndc = new T.Vector2(), _ebene = new T.Plane(new T.Vector3(0, 1, 0), 0), _hit = new T.Vector3();
Motor.prototype.bodenPunkt = function (px, py) {
  var rc = this.renderer.domElement.getBoundingClientRect();
  _ndc.set((px - rc.left) / rc.width * 2 - 1, -(py - rc.top) / rc.height * 2 + 1);
  _ray.setFromCamera(_ndc, this.kamera);
  return _ray.ray.intersectPlane(_ebene, _hit) ? { x: _hit.x, z: _hit.z } : null;
};
/* Weltpunkt → Bildschirm (für Zahlen, die aufsteigen) */
var _v3 = new T.Vector3();
Motor.prototype.aufSchirm = function (x, y, z) {
  _v3.set(x, y, z).project(this.kamera);
  var rc = this.renderer.domElement.getBoundingClientRect();
  return { x: (_v3.x + 1) / 2 * rc.width, y: (1 - _v3.y) / 2 * rc.height, vorne: _v3.z < 1 };
};

})();
/* 🕳️ Loch Nimmersatt – Teil 4: Welten (Boden malen + Dinge verteilen) */
(function () {
'use strict';
var L = window.LochTeile;
var PI = Math.PI;

function zufall(seed) { // mulberry32
  var a = seed >>> 0;
  return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
L.zufall = zufall;

/* ---------- Verteiler mit Abstand ---------- */
function Verteiler(breite, tiefe, rnd) {
  this.b = breite; this.t = tiefe; this.rnd = rnd; this.c = 8; this.g = new Map(); this.liste = [];
}
Verteiler.prototype._k = function (x, z) { return Math.floor(x / this.c) * 7919 + Math.floor(z / this.c); };
Verteiler.prototype.frei = function (x, z, r) {
  var c = this.c, rr = r + 30;
  for (var i = Math.floor((x - rr) / c); i <= Math.floor((x + rr) / c); i++) for (var j = Math.floor((z - rr) / c); j <= Math.floor((z + rr) / c); j++) {
    var l = this.g.get(i * 7919 + j); if (!l) continue;
    for (var n = 0; n < l.length; n++) { var o = l[n]; var dx = o.x - x, dz = o.z - z; if (dx * dx + dz * dz < (o.r + r) * (o.r + r)) return false; }
  }
  return Math.abs(x) + r < this.b / 2 - 1 && Math.abs(z) + r < this.t / 2 - 1;
};
Verteiler.prototype.setz = function (typ, x, z, ry, s, extra) {
  var t = L.TYPEN[typ], geo = L.geometrie(t), bb = geo.boundingBox;
  var r = Math.hypot(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2 * s * 0.85;
  var o = { typ: typ, x: x, z: z, ry: ry, s: s, r: r };
  if (extra) for (var k in extra) o[k] = extra[k];
  var kk = this._k(x, z); var l = this.g.get(kk); if (!l) { l = []; this.g.set(kk, l); } l.push(o);
  this.liste.push(o);
  return o;
};
/* versucht n Stück im Bereich (Funktion pos() → {x,z}) zu setzen */
Verteiler.prototype.streue = function (typ, n, s0, s1, pos, opt) {
  var rnd = this.rnd, t = L.TYPEN[typ], bb = L.geometrie(t).boundingBox, rb = Math.hypot(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2;
  var gesetzt = 0;
  for (var i = 0; i < n * 6 && gesetzt < n; i++) {
    var p = pos(rnd), s = s0 + (s1 - s0) * rnd();
    var r = rb * s * 0.85 + (opt && opt.luft || 0);
    if (!this.frei(p.x, p.z, r)) continue;
    this.setz(typ, p.x, p.z, opt && opt.ry != null ? opt.ry : rnd() * PI * 2, s, opt && opt.extra);
    gesetzt++;
  }
  return gesetzt;
};
function ueberall(b, t) { return function (rnd) { return { x: (rnd() - 0.5) * b, z: (rnd() - 0.5) * t }; }; }
function kreis(x, z, r) { return function (rnd) { var a = rnd() * PI * 2, d = Math.sqrt(rnd()) * r; return { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d }; }; }
function rechteck(x0, z0, x1, z1) { return function (rnd) { return { x: x0 + (x1 - x0) * rnd(), z: z0 + (z1 - z0) * rnd() }; }; }

/* ---------- Boden-Maler ---------- */
function leinwand(b, t, px) {
  var c = document.createElement('canvas'); var sk = Math.min(px / b, px / t);
  c.width = Math.round(b * sk); c.height = Math.round(t * sk);
  var g = c.getContext('2d');   // (der Motor holt das fertige Bild danach in den normalen Speicher: bodenSichern)
  g.setTransform(sk, 0, 0, sk, b / 2 * sk, t / 2 * sk); // Weltkoordinaten (Mitte = 0,0)
  return { c: c, g: g, sk: sk };
}
function flecken(g, rnd, b, t, n, farben, r0, r1, alpha) {
  for (var i = 0; i < n; i++) {
    g.globalAlpha = alpha || 0.35; g.fillStyle = farben[Math.floor(rnd() * farben.length)];
    g.beginPath(); g.ellipse((rnd() - 0.5) * b, (rnd() - 0.5) * t, r0 + rnd() * (r1 - r0), r0 + rnd() * (r1 - r0), rnd() * PI, 0, PI * 2); g.fill();
  }
  g.globalAlpha = 1;
}
function karo(g, x, z, w, d, f1, f2, n) {
  var sw = w / n, sd = d / n;
  for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? f1 : f2; g.fillRect(x - w / 2 + i * sw, z - d / 2 + j * sd, sw + 0.02, sd + 0.02); }
}

/* ---------- Jahreszeit / Stimmung ---------- */
L.STIMMUNGEN = {
  sommer: { name: 'Verano', himmel: 0xbfe3ff, nacht: 0, laub: null },
  herbst: { name: 'Otoño', himmel: 0xffe0b8, nacht: 0, laub: [0xe65100, 0xf9a825, 0xd84315, 0x8d6e63], gras: 'herbst' },
  winter: { name: 'Invierno', himmel: 0xdde8f3, nacht: 0, laub: [0xf5f7fa, 0xdfe7ee, 0xc9d6e0], gras: 'winter' },
  nacht: { name: 'Noche', himmel: 0x1b2340, nacht: 1, laub: null },
  weltall: { name: 'Espacio', himmel: 0x15112e, nacht: 0.3, laub: null },
  zimmer: { name: 'Día', himmel: 0xffe6cc, nacht: 0, laub: null }
};
function grasFarben(st) {
  if (st && st.gras === 'herbst') return { grund: '#9db34a', fl: ['#b5a33f', '#c78a3a', '#8fa641'], umland: 0x9aa84a };
  if (st && st.gras === 'winter') return { grund: '#eef3f7', fl: ['#ffffff', '#dfe8f0', '#e8eef4'], umland: 0xe8eef3 };
  return { grund: '#78c04a', fl: ['#86cc55', '#69b23f', '#93d35f', '#5fa83a'], umland: 0x74b947 };
}
function laubFarbe(st, rnd) { return st && st.laub ? st.laub[Math.floor(rnd() * st.laub.length)] : null; }

/* ======================================================================
   THEMEN: jede Funktion baut {groesse, boden, objekte, …}
   ====================================================================== */
var THEMEN = L.THEMEN = {};

/* ---------- 🍉 Obstwiese ---------- */
THEMEN.obst = { name: 'Huerto', symbol: '🍉', r0: 0.5, zeit: 150, boss: 'riesenmelone', beta: 0.34,
  bau: function (seed, st, stufe) {
    var rnd = zufall(seed), B = 120 + stufe * 10, T2 = B;
    var V = new Verteiler(B, T2, rnd), gf = grasFarben(st);
    var lw = leinwand(B, T2, 2048), g = lw.g;
    g.fillStyle = gf.grund; g.fillRect(-B / 2, -T2 / 2, B, T2);
    flecken(g, rnd, B, T2, 260, gf.fl, 2, 9, 0.35);
    // Weg
    g.strokeStyle = st && st.gras === 'winter' ? '#cfd8e0' : '#d8b98a'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath();
    g.moveTo(-B / 2, -10); g.bezierCurveTo(-20, -40, 10, 30, B / 2, 5); g.stroke();
    // Decken
    var decken = [];
    for (var i = 0; i < 6; i++) {
      var dx = (rnd() - 0.5) * (B - 30), dz = (rnd() - 0.5) * (T2 - 30), dw = 12 + rnd() * 6, dd = 10 + rnd() * 5;
      decken.push({ x: dx, z: dz, w: dw, d: dd });
      g.save(); g.translate(dx, dz); g.rotate(rnd() * 0.6 - 0.3);
      karo(g, 0, 0, dw, dd, ['#e53935', '#1e88e5', '#43a047', '#fb8c00'][i % 4], '#ffffff', 8); g.restore();
    }
    // Boss
    V.setz('riesenmelone', (rnd() - 0.5) * B * 0.5, -T2 * 0.32, rnd() * PI, 1, { boss: true });
    // Große Dinge
    V.streue('obstbaum', 8 + stufe, 4.2, 5, ueberall(B, T2), { extra: {} });
    V.streue('baum', 6, 4.2, 5.2, ueberall(B, T2));
    V.streue('gartenhaus', 1 + (stufe > 1 ? 1 : 0), 1.3, 1.45, ueberall(B * 0.8, T2 * 0.8));
    decken.forEach(function (d) {
      V.streue('picknicktisch', rnd() < 0.5 ? 1 : 0, 1.3, 1.4, kreis(d.x, d.z, 4));
      V.streue('schirm', 1, 1.2, 1.4, kreis(d.x, d.z, 6));
      V.streue('korb', 1, 1, 1.2, kreis(d.x, d.z, 5));
      V.streue('kuehlbox', rnd() < 0.6 ? 1 : 0, 1, 1.1, kreis(d.x, d.z, 6));
      V.streue('klappstuhl', 2, 1, 1.1, kreis(d.x, d.z, 8));
      V.streue('kuchen', 1, 1, 1.2, kreis(d.x, d.z, 4));
      ['teller', 'becher', 'flasche', 'muffin', 'apfel', 'banane', 'traube', 'kirsche', 'erdbeere', 'orange'].forEach(function (t) { V.streue(t, 3, 0.9, 1.15, kreis(d.x, d.z, 6)); });
    });
    V.streue('fahrrad', 3, 1.0, 1.1, ueberall(B, T2));
    V.streue('busch', 18, 2.5, 3.5, ueberall(B, T2));
    V.streue('stein', 14, 1.2, 2.2, ueberall(B, T2));
    V.streue('blumentopf', 10, 1.2, 1.6, ueberall(B, T2));
    V.streue('ball', 6, 1.0, 1.3, ueberall(B, T2));
    V.streue('gieskanne', 5, 1, 1.2, ueberall(B, T2));
    V.streue('melone', 10, 0.9, 1.2, ueberall(B, T2));
    V.streue('honigmelone', 10, 0.9, 1.2, ueberall(B, T2));
    V.streue('ananas', 14, 0.9, 1.2, ueberall(B, T2));
    V.streue('kokosnuss', 12, 0.9, 1.1, ueberall(B, T2));
    var klein = { apfel: 120, birne: 60, orange: 80, zitrone: 50, pfirsich: 50, kiwi: 50, banane: 45, muffin: 25, becher: 25, flasche: 20, teller: 15, traube: 60, kirsche: 140, erdbeere: 150, beere: 220, pilz: 40, blume: 140 };
    Object.keys(klein).forEach(function (t) { V.streue(t, Math.round(klein[t] * (1 + stufe * 0.15)), 0.85, 1.2, ueberall(B, T2)); });
    // Zaun rundum (Lücken)
    for (var x = -B / 2 + 6; x < B / 2 - 6; x += 10.5) { if (rnd() < 0.85) V.setz('zaun', x, -T2 / 2 + 3, 0, 2.5); if (rnd() < 0.85) V.setz('zaun', x, T2 / 2 - 3, 0, 2.5); }
    var lb = laubFarbe(st, rnd); if (lb != null) V.liste.forEach(function (o) { if (o.typ === 'baum' || o.typ === 'obstbaum' || o.typ === 'busch') o.farbe = laubFarbe(st, rnd); });
    return { groesse: [B, T2], boden: lw.c, objekte: V.liste, umland: gf.umland };
  } };

/* ---------- 🏖️ Strand ---------- */
THEMEN.strand = { name: 'Playa', symbol: '🏖️', r0: 0.6, zeit: 150, boss: 'leuchtturm', beta: 0.34,
  bau: function (seed, st, stufe) {
    var rnd = zufall(seed), B = 150 + stufe * 10, T2 = B, V = new Verteiler(B, T2, rnd);
    var lw = leinwand(B, T2, 2048), g = lw.g;
    g.fillStyle = '#ecd39a'; g.fillRect(-B / 2, -T2 / 2, B, T2);
    flecken(g, rnd, B, T2, 240, ['#f3dca8', '#e3c588', '#f6e4b8'], 2, 8, 0.4);
    // nasser Sand + Wasser oben
    var gr = g.createLinearGradient(0, -T2 / 2, 0, -T2 / 2 + 22);
    gr.addColorStop(0, '#3fa7d6'); gr.addColorStop(0.35, '#7fd0e8'); gr.addColorStop(0.55, '#d9c38e'); gr.addColorStop(1, 'rgba(236,211,154,0)');
    g.fillStyle = gr; g.fillRect(-B / 2, -T2 / 2, B, 22);
    // Holzsteg
    g.fillStyle = '#b07a45'; g.fillRect(-3, -T2 / 2 + 15, 6, T2 - 15);
    for (var z = -T2 / 2 + 15; z < T2 / 2; z += 1.4) { g.fillStyle = '#8d5a2b'; g.fillRect(-3, z, 6, 0.15); }
    // Handtücher
    var tuecher = [];
    for (var i = 0; i < 14; i++) {
      var tx = (rnd() - 0.5) * (B - 20), tz = (rnd() - 0.4) * (T2 - 40), tw = 4 + rnd() * 2, td = 7 + rnd() * 3;
      if (Math.abs(tx) < 6) tx += 12; tuecher.push({ x: tx, z: tz });
      g.save(); g.translate(tx, tz); g.rotate(rnd() * 0.8 - 0.4);
      var f = ['#e53935', '#1e88e5', '#fdd835', '#43a047', '#ec407a', '#ff7043'];
      for (var s = 0; s < 6; s++) { g.fillStyle = s % 2 ? '#ffffff' : f[i % f.length]; g.fillRect(-tw / 2, -td / 2 + s * td / 6, tw, td / 6 + 0.02); }
      g.restore();
    }
    V.setz('leuchtturm', B * 0.32, -T2 * 0.3, PI / 2, 1, { boss: true });
    V.streue('palme', 16, 2.0, 2.6,rechteck(-B / 2 + 5, 0, B / 2 - 5, T2 / 2 - 5));
    V.streue('strandhuette', 4, 1, 1.15, rechteck(-B / 2 + 10, T2 / 4, B / 2 - 10, T2 / 2 - 8));
    V.streue('eiswagen', 2, 0.95, 1, ueberall(B * 0.7, T2 * 0.6));
    V.streue('rettungsturm', 2, 1, 1, rechteck(-B / 2 + 10, -T2 / 2 + 22, B / 2 - 10, -T2 / 2 + 32));
    V.streue('boot', 4, 1, 1.1, rechteck(-B / 2 + 8, -T2 / 2 + 16, B / 2 - 8, -T2 / 2 + 26));
    tuecher.forEach(function (t) {
      V.streue('schirm', 1, 0.8, 0.95, kreis(t.x, t.z, 5));
      V.streue('liege', 1, 0.9, 1, kreis(t.x, t.z, 6));
      V.streue('strandkorb', rnd() < 0.4 ? 1 : 0, 0.95, 1.05, kreis(t.x, t.z, 7));
      ['eimer', 'schaufel', 'flipflop', 'ball', 'kuehlbox', 'flasche', 'becher'].forEach(function (k) { V.streue(k, rnd() < 0.7 ? 2 : 1, 0.8, 1.1, kreis(t.x, t.z, 5)); });
    });
    V.streue('surfbrett', 10, 0.9, 1.1, ueberall(B, T2));
    V.streue('sandburg', 10, 0.9, 1.6, ueberall(B, T2));
    V.streue('stein', 14, 1, 2.5, rechteck(-B / 2, -T2 / 2 + 18, B / 2, T2 / 2));
    var klein = { muschel: 260, seestern: 120, eimer: 30, schaufel: 30, flipflop: 40, ball: 20, kokosnuss: 30, becher: 30, flasche: 25, zitrone: 30, melone: 10, kuehlbox: 8, eistuete: 40 };
    Object.keys(klein).forEach(function (t) { V.streue(t, Math.round(klein[t] * (1 + stufe * 0.15)), 0.8, 1.2, ueberall(B, T2)); });
    return { groesse: [B, T2], boden: lw.c, objekte: V.liste, umland: 0x3fa7d6 };
  } };

/* ---------- Straßennetz (für Städte) ---------- */
function stadtBoden(B, T2, blk, str, rnd, st, gross) {
  var lw = leinwand(B, T2, gross ? 4096 : 2048), g = lw.g, gf = grasFarben(st);
  g.fillStyle = '#5b6068'; g.fillRect(-B / 2, -T2 / 2, B, T2);
  var schritt = blk + str, bloecke = [];
  var nx = Math.floor(B / schritt), nz = Math.floor(T2 / schritt);
  var ox = -nx * schritt / 2 + str / 2, oz = -nz * schritt / 2 + str / 2;
  for (var i = 0; i < nx; i++) for (var j = 0; j < nz; j++) {
    var x0 = ox + i * schritt + str / 2, z0 = oz + j * schritt + str / 2;
    g.fillStyle = '#c9c7c0'; g.fillRect(x0 - 2.5, z0 - 2.5, blk + 5, blk + 5);    // Gehweg
    g.fillStyle = gf.grund; g.fillRect(x0 + 1, z0 + 1, blk - 2, blk - 2);           // Grün
    bloecke.push({ x0: x0, z0: z0, x1: x0 + blk, z1: z0 + blk, cx: x0 + blk / 2, cz: z0 + blk / 2, i: i, j: j });
  }
  // Mittellinien
  g.strokeStyle = '#f1f1e6'; g.lineWidth = 0.3; g.setLineDash([3, 3]);
  for (i = 0; i <= nx; i++) { var x = ox + i * schritt; g.beginPath(); g.moveTo(x, -T2 / 2); g.lineTo(x, T2 / 2); g.stroke(); }
  for (j = 0; j <= nz; j++) { var z = oz + j * schritt; g.beginPath(); g.moveTo(-B / 2, z); g.lineTo(B / 2, z); g.stroke(); }
  g.setLineDash([]);
  // Zebrastreifen
  g.fillStyle = '#f1f1e6';
  for (i = 0; i <= nx; i++) for (j = 0; j <= nz; j++) {
    var cx = ox + i * schritt, cz = oz + j * schritt;
    for (var s = -3; s <= 3; s++) { g.fillRect(cx + s * 1.2 - 0.3, cz - str / 2 - 2.4, 0.6, 2.2); g.fillRect(cx - str / 2 - 2.4, cz + s * 1.2 - 0.3, 2.2, 0.6); }
  }
  return { lw: lw, g: g, bloecke: bloecke, ox: ox, oz: oz, schritt: schritt, nx: nx, nz: nz, gf: gf };
}
function strassenDinge(V, S, rnd, dichte, autos) {
  var str = S.schritt - (S.bloecke[0].x1 - S.bloecke[0].x0);
  S.bloecke.forEach(function (b) {
    // Laternen + Kleinkram am Gehweg
    for (var t = 0; t < 4; t++) {
      var seite = t;
      for (var k = 0; k < 3; k++) {
        var f = (k + 0.5) / 3, x, z;
        if (seite === 0) { x = b.x0 + f * (b.x1 - b.x0); z = b.z0 - 1.3; } else if (seite === 1) { x = b.x0 + f * (b.x1 - b.x0); z = b.z1 + 1.3; }
        else if (seite === 2) { x = b.x0 - 1.3; z = b.z0 + f * (b.z1 - b.z0); } else { x = b.x1 + 1.3; z = b.z0 + f * (b.z1 - b.z0); }
        if (V.frei(x, z, 0.4)) V.setz(rnd() < 0.5 ? 'laterne' : (rnd() < 0.5 ? 'baum' : 'blumenkuebel'), x, z, rnd() * 6, rnd() < 0.5 ? 1 : 1.1);
        var klein = ['hydrant', 'muelltonne', 'briefkasten', 'parkuhr', 'bank', 'leitkegel', 'schild', 'roller', 'fahrrad'];
        for (var n = 0; n < dichte; n++) { var kx = x + (rnd() - 0.5) * 6, kz = z + (rnd() - 0.5) * 1.2; if (seite > 1) { kx = x + (rnd() - 0.5) * 1.2; kz = z + (rnd() - 0.5) * 6; } var typ = klein[Math.floor(rnd() * klein.length)]; if (V.frei(kx, kz, 0.5)) V.setz(typ, kx, kz, seite > 1 ? PI / 2 : 0, typ === 'fahrrad' ? 0.42 : 1); }
      }
    }
  });
  // Ampeln an Kreuzungen
  for (var i = 0; i <= S.nx; i++) for (var j = 0; j <= S.nz; j++) { var cx = S.ox + i * S.schritt, cz = S.oz + j * S.schritt; if (rnd() < 0.5 && V.frei(cx + str / 2 + 0.8, cz + str / 2 + 0.8, 0.4)) V.setz('ampel', cx + str / 2 + 0.8, cz + str / 2 + 0.8, PI, 1); }
  // Fahrzeuge auf den Straßen
  var fz = autos.typen;
  for (var a = 0; a < autos.n; a++) {
    var waag = rnd() < 0.5, idx = Math.floor(rnd() * ((waag ? S.nz : S.nx) + 1)), spur = (rnd() < 0.5 ? -1 : 1) * str * 0.22;
    var pos = (rnd() - 0.5) * (waag ? V.b : V.t) * 0.95;
    var x2 = waag ? pos : S.ox + idx * S.schritt + spur, z2 = waag ? S.oz + idx * S.schritt + spur : pos;
    var typ2 = fz[Math.floor(rnd() * fz.length)], rr = typ2 === 'bus' || typ2 === 'lkw' || typ2 === 'feuerwehr' ? 6 : 3;
    if (V.frei(x2, z2, rr)) V.setz(typ2, x2, z2, waag ? (spur > 0 ? 0 : PI) : (spur > 0 ? -PI / 2 : PI / 2), 1);
  }
}

/* ---------- 🏘️ Kleinstadt ---------- */
THEMEN.dorf = { name: 'Pueblo', symbol: '🏘️', r0: 0.6, zeit: 165, boss: 'rathaus', beta: 0.3,
  bau: function (seed, st, stufe) {
    var rnd = zufall(seed), blk = 38, str = 10, n = 5 + Math.min(2, stufe), B = n * (blk + str), T2 = B, V = new Verteiler(B, T2, rnd);
    var S = stadtBoden(B, T2, blk, str, rnd, st, false), g = S.g;
    var mitte = S.bloecke[Math.floor(S.bloecke.length / 2)];
    // Marktplatz
    g.fillStyle = '#d8cdb8'; g.fillRect(mitte.x0 + 1, mitte.z0 + 1, blk - 2, blk - 2);
    for (var p = 0; p < 30; p++) { g.fillStyle = 'rgba(160,140,110,0.25)'; g.fillRect(mitte.x0 + 1 + rnd() * (blk - 4), mitte.z0 + 1 + rnd() * (blk - 4), 2, 2); }
    V.setz('rathaus', mitte.cx, mitte.cz - 4, 0, 1, { boss: true });
    V.streue('brunnen', 1, 1, 1, kreis(mitte.cx, mitte.cz + 13, 2));
    V.streue('bank', 4, 1, 1, kreis(mitte.cx, mitte.cz + 13, 9));
    V.streue('kiosk', 1, 1, 1, kreis(mitte.cx + 14, mitte.cz + 14, 2));
    var sonder = ['kirche', 'schule', 'feuerwache', 'tankstelle', 'wasserturm', 'park', 'laeden', 'park'];
    var rot = function () { return [0, PI / 2, PI, -PI / 2][Math.floor(rnd() * 4)]; };
    S.bloecke.forEach(function (b, bi) {
      if (b === mitte) return;
      var art = bi % 4 === 1 && sonder.length ? sonder.shift() : 'haeuser';
      if (art === 'park') {
        S.g.fillStyle = '#6dbb45'; S.g.fillRect(b.x0 + 1, b.z0 + 1, blk - 2, blk - 2);
        V.streue('baum', 10, 1.3, 1.7, rechteck(b.x0 + 3, b.z0 + 3, b.x1 - 3, b.z1 - 3));
        V.streue('busch', 8, 1, 1.4, rechteck(b.x0 + 2, b.z0 + 2, b.x1 - 2, b.z1 - 2));
        V.streue('bank', 5, 1, 1, rechteck(b.x0 + 3, b.z0 + 3, b.x1 - 3, b.z1 - 3));
        V.streue('blume', 30, 1.5, 2, rechteck(b.x0 + 2, b.z0 + 2, b.x1 - 2, b.z1 - 2));
        V.streue('denkmal', 1, 0.8, 0.9, kreis(b.cx, b.cz, 3));
        return;
      }
      if (art === 'laeden') {
        [b.x0 + 7, b.x1 - 7].forEach(function (x) { V.setz('laden', x, b.z0 + 6, PI, 1); V.setz('laden', x, b.z1 - 6, 0, 1); });
        V.streue('auto', 6, 1, 1, rechteck(b.x0 + 4, b.cz - 6, b.x1 - 4, b.cz + 6));
        return;
      }
      if (art !== 'haeuser') { V.setz(art, b.cx, b.cz, rot(), 1); }
      // Häuser am Rand
      var typen = ['haus_rot', 'haus_grau', 'haus_braun', 'haus_rot', 'reihenhaus'];
      [[b.x0 + 6, b.z0 + 6], [b.x1 - 6, b.z0 + 6], [b.x0 + 6, b.z1 - 6], [b.x1 - 6, b.z1 - 6], [b.cx, b.z0 + 6], [b.cx, b.z1 - 6]].forEach(function (q, qi) {
        if (art !== 'haeuser' && (qi > 3 || rnd() < 0.5)) return;
        var t = typen[Math.floor(rnd() * typen.length)];
        if (t === 'reihenhaus' && qi < 4) t = 'haus_rot';
        var ry = q[1] < b.cz ? PI : 0;
        if (V.frei(q[0], q[1], t === 'reihenhaus' ? 8 : 5)) V.setz(t, q[0], q[1], ry, 0.95 + rnd() * 0.12);
      });
      // Gärten
      V.streue('baum', 4, 1.1, 1.5, rechteck(b.x0 + 2, b.z0 + 2, b.x1 - 2, b.z1 - 2));
      V.streue('busch', 6, 0.8, 1.2, rechteck(b.x0 + 2, b.z0 + 2, b.x1 - 2, b.z1 - 2));
      V.streue('hecke', 3, 1, 1, rechteck(b.x0 + 2, b.z0 + 2, b.x1 - 2, b.z1 - 2), { ry: 0 });
      ['blume', 'blumentopf', 'gieskanne', 'ball', 'fahrrad', 'muelltonne', 'zaun', 'schubkarre', 'pilz', 'kuerbis'].forEach(function (t) {
        V.streue(t, t === 'blume' ? 10 : 2, t === 'fahrrad' ? 0.42 : (t === 'blume' || t === 'pilz' ? 1.6 : 1), t === 'fahrrad' ? 0.45 : (t === 'blume' || t === 'pilz' ? 2.2 : 1.15), rechteck(b.x0 + 2, b.z0 + 2, b.x1 - 2, b.z1 - 2));
      });
      V.streue('auto', 1, 1, 1, rechteck(b.x0 + 3, b.z0 + 3, b.x1 - 3, b.z1 - 3));
    });
    strassenDinge(V, S, rnd, 2, { n: 40 + stufe * 6, typen: ['auto', 'auto', 'kleinwagen', 'kleinwagen', 'lieferwagen', 'bus', 'taxi'] });
    V.streue('haltestelle', 5, 1, 1, ueberall(B, T2));
    V.streue('telefonzelle', 4, 1, 1, ueberall(B, T2));
    var lb = laubFarbe(st, rnd); if (lb != null) V.liste.forEach(function (o) { if (o.typ === 'baum' || o.typ === 'busch' || o.typ === 'hecke') o.farbe = laubFarbe(st, rnd); });
    return { groesse: [B, T2], boden: S.lw.c, objekte: V.liste, umland: S.gf.umland };
  } };

/* ---------- 🚜 Bauernhof ---------- */
THEMEN.hof = { name: 'Granja', symbol: '🚜', r0: 0.6, zeit: 165, boss: 'riesenkuerbis', beta: 0.3,
  bau: function (seed, st, stufe) {
    var rnd = zufall(seed), B = 200 + stufe * 14, T2 = B, V = new Verteiler(B, T2, rnd);
    var lw = leinwand(B, T2, 2048), g = lw.g, gf = grasFarben(st);
    g.fillStyle = gf.grund; g.fillRect(-B / 2, -T2 / 2, B, T2);
    flecken(g, rnd, B, T2, 260, gf.fl, 3, 12, 0.3);
    // Felder
    var felder = [];
    for (var i = 0; i < 6; i++) {
      var fx = (i % 3 - 1) * B * 0.3, fz = (i < 3 ? -1 : 1) * T2 * 0.24, fw = B * 0.24, fd = T2 * 0.28;
      var art = ['karotte', 'kohl', 'kuerbis', 'mais', 'kohl', 'karotte'][i];
      felder.push({ x: fx, z: fz, w: fw, d: fd, art: art });
      g.fillStyle = st && st.gras === 'winter' ? '#e3e9ee' : '#8b5e3c'; g.fillRect(fx - fw / 2, fz - fd / 2, fw, fd);
      g.fillStyle = st && st.gras === 'winter' ? '#d0d9e1' : '#6f4a2e';
      for (var r = fx - fw / 2; r < fx + fw / 2; r += 2.2) g.fillRect(r, fz - fd / 2, 0.7, fd);
    }
    // Hof in der Mitte
    g.fillStyle = '#c8b68f'; g.beginPath(); g.ellipse(0, 0, 34, 28, 0, 0, PI * 2); g.fill();
    g.strokeStyle = '#c8b68f'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 0); g.lineTo(B / 2, 0); g.moveTo(0, 0); g.lineTo(0, T2 / 2); g.stroke();
    V.setz('riesenkuerbis', -B * 0.12, T2 * 0.02, 0, 1, { boss: true });
    V.setz('scheune', 14, -12, PI, 1); V.setz('bauernhaus', 16, 16, 0, 1); V.setz('silo', 30, -8, 0, 1);
    if (stufe > 0) V.setz('silo', 30, 2, 0, 0.9);
    V.streue('windrad', 3, 0.9, 1, function (rr) { return { x: (rr() < 0.5 ? -1 : 1) * B * 0.42, z: (rr() - 0.5) * T2 * 0.8 }; });
    V.streue('ziehbrunnen', 1, 1, 1, kreis(2, 10, 3));
    V.streue('huehnerstall', 3, 1, 1.1, kreis(-6, -16, 8));
    V.streue('maehdrescher', 1 + (stufe > 1 ? 1 : 0), 1, 1, ueberall(B * 0.8, T2 * 0.8));
    V.streue('traktor', 4, 1, 1.05, ueberall(B * 0.8, T2 * 0.8));
    V.streue('anhaenger', 3, 1, 1, kreis(0, 0, 30));
    V.streue('heuballen', 16, 1, 1.15, ueberall(B, T2));
    V.streue('heukiste', 14, 1, 1.1, kreis(0, 0, 40));
    felder.forEach(function (f) {
      var dichte = f.art === 'kuerbis' ? 0.06 : (f.art === 'mais' ? 0.14 : 0.18);
      var anzahl = Math.round(f.w * f.d * dichte);
      V.streue(f.art, anzahl, f.art === 'kuerbis' ? 0.8 : 0.9, f.art === 'kuerbis' ? 1.6 : 1.15, rechteck(f.x - f.w / 2 + 1, f.z - f.d / 2 + 1, f.x + f.w / 2 - 1, f.z + f.d / 2 - 1), { ry: f.art === 'karotte' ? PI / 2 : null });
      V.streue('schubkarre', 1, 1, 1, kreis(f.x + f.w / 2, f.z, 4));
      V.streue('holzkiste', 3, 1, 1, kreis(f.x + f.w / 2 + 2, f.z, 6));
    });
    V.streue('baum', 26, 1.5, 2.2, ueberall(B, T2));
    V.streue('tanne', 12, 1.5, 2.2, ueberall(B, T2));
    V.streue('busch', 20, 1, 1.4, ueberall(B, T2));
    var klein = { fass: 14, milchkanne: 16, kartoffelsack: 18, holzkiste: 10, eimer: 14, stein: 20, blume: 120, pilz: 50, apfel: 40, kohl: 20, kuerbis: 12, gieskanne: 6, zaun: 30 };
    Object.keys(klein).forEach(function (t) { V.streue(t, Math.round(klein[t] * (1 + stufe * 0.15)), t === 'blume' || t === 'pilz' ? 1.6 : 0.9, t === 'blume' || t === 'pilz' ? 2.2 : 1.15, ueberall(B, T2)); });
    var lb = laubFarbe(st, rnd); if (lb != null) V.liste.forEach(function (o) { if (o.typ === 'baum' || o.typ === 'busch') o.farbe = laubFarbe(st, rnd); });
    return { groesse: [B, T2], boden: lw.c, objekte: V.liste, umland: gf.umland };
  } };

/* ---------- 🍭 Süßigkeitenland ---------- */
THEMEN.suess = { name: 'Dulcelandia', symbol: '🍭', r0: 0.6, zeit: 150, boss: 'riesentorte', beta: 0.34,
  bau: function (seed, st, stufe) {
    var rnd = zufall(seed), B = 170 + stufe * 12, T2 = B, V = new Verteiler(B, T2, rnd);
    var lw = leinwand(B, T2, 2048), g = lw.g;
    var winter = st && st.gras === 'winter';
    g.fillStyle = winter ? '#f3f0fa' : '#ffd6e8'; g.fillRect(-B / 2, -T2 / 2, B, T2);
    flecken(g, rnd, B, T2, 220, winter ? ['#ffffff', '#e8e2f7'] : ['#ffe3f0', '#d9f5e8', '#fff2c7', '#e4dcff'], 3, 12, 0.6);
    // Schokofluss (Deko)
    g.strokeStyle = '#6d4428'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(-B / 2, T2 * 0.3);
    g.bezierCurveTo(-B * 0.2, T2 * 0.1, B * 0.1, T2 * 0.45, B / 2, T2 * 0.2); g.stroke();
    g.strokeStyle = '#8d5a2b'; g.lineWidth = 2; g.stroke();
    // Zuckerstangen-Wege
    g.lineWidth = 4; g.setLineDash([2, 2]); g.strokeStyle = '#ffffff'; g.beginPath(); g.moveTo(-B / 2, -T2 * 0.1); g.lineTo(B / 2, -T2 * 0.15); g.moveTo(-B * 0.1, -T2 / 2); g.lineTo(-B * 0.05, T2 / 2); g.stroke();
    g.strokeStyle = '#e53935'; g.lineDashOffset = 2; g.stroke(); g.setLineDash([]);
    V.setz('riesentorte', B * 0.18, -T2 * 0.3, 0, 1, { boss: true });
    V.streue('lebkuchenhaus', 4 + stufe, 1, 1.15, ueberall(B * 0.85, T2 * 0.85));
    V.streue('eisturm', 3, 0.9, 1, ueberall(B * 0.85, T2 * 0.85));
    V.streue('schokobrunnen', 3, 1, 1.2, ueberall(B * 0.85, T2 * 0.85));
    V.streue('lollibaum', 14, 0.9, 1.4, ueberall(B, T2));
    V.streue('zuckerwatte', 16, 1, 1.5, ueberall(B, T2));
    V.streue('zuckerstange', 18, 1.5, 3, ueberall(B, T2));
    V.streue('cupcake', 30, 1.5, 3, ueberall(B, T2));
    V.streue('donut', 30, 1.5, 3.5, ueberall(B, T2));
    V.streue('eistuete', 30, 1.2, 2.4, ueberall(B, T2));
    V.streue('schokoriegel', 24, 1.2, 2.5, ueberall(B, T2));
    var klein = { bonbon: 200, gummibaer: 170, makrone: 110, marshmallow: 130, keks: 110, lolli: 90, donut: 60, cupcake: 40, muffin: 40, erdbeere: 60, kirsche: 60 };
    Object.keys(klein).forEach(function (t) { V.streue(t, Math.round(klein[t] * (1 + stufe * 0.15)), 0.9, 1.3, ueberall(B, T2)); });
    return { groesse: [B, T2], boden: lw.c, objekte: V.liste, umland: winter ? 0xf3f0fa : 0xffcfe4 };
  } };

/* ---------- 🏙️ Großstadt ---------- */
THEMEN.stadt = { name: 'Gran ciudad', symbol: '🏙️', r0: 1.0, zeit: 180, boss: 'fernsehturm', beta: 0.26,
  bau: function (seed, st, stufe) {
    var rnd = zufall(seed), blk = 46, str = 14, n = 7 + Math.min(2, stufe), B = n * (blk + str), T2 = B, V = new Verteiler(B, T2, rnd);
    var S = stadtBoden(B, T2, blk, str, rnd, st, true), g = S.g;
    var mi = Math.floor(n / 2);
    S.bloecke.forEach(function (b) {
      var d = Math.max(Math.abs(b.i - mi), Math.abs(b.j - mi)); // Abstand zur Mitte
      if (b.i === mi && b.j === mi) { // Turm-Platz
        g.fillStyle = '#cfc8b8'; g.fillRect(b.x0 + 1, b.z0 + 1, blk - 2, blk - 2);
        V.setz('fernsehturm', b.cx, b.cz, 0, 1, { boss: true });
        V.streue('bank', 6, 1, 1, kreis(b.cx, b.cz, 18)); V.streue('baum', 6, 1.2, 1.5, kreis(b.cx, b.cz, 20));
        return;
      }
      var wurf = rnd();
      if (wurf < 0.1 && d > 1) { // Park
        g.fillStyle = '#6dbb45'; g.fillRect(b.x0 + 1, b.z0 + 1, blk - 2, blk - 2);
        V.streue('baum', 16, 1.4, 2, rechteck(b.x0 + 3, b.z0 + 3, b.x1 - 3, b.z1 - 3));
        V.streue('brunnen', 1, 1.2, 1.4, kreis(b.cx, b.cz, 3)); V.streue('bank', 6, 1, 1, rechteck(b.x0 + 3, b.z0 + 3, b.x1 - 3, b.z1 - 3));
        V.streue('kiosk', 1, 1, 1, rechteck(b.x0 + 3, b.z0 + 3, b.x1 - 3, b.z1 - 3)); V.streue('denkmal', 1, 1, 1.2, kreis(b.cx, b.cz, 8));
        return;
      }
      if (wurf < 0.16 && d > 1) { g.fillStyle = '#7d8086'; g.fillRect(b.x0 + 1, b.z0 + 1, blk - 2, blk - 2); V.setz('stadion', b.cx, b.cz, 0, 0.55); return; }
      if (wurf < 0.22) { V.setz('kran', b.cx - 10, b.cz, rnd() * PI * 2, 1); V.setz('parkhaus', b.cx + 6, b.cz + 8, 0, 0.75); V.streue('leitkegel', 12, 1, 1.2, rechteck(b.x0 + 2, b.z0 + 2, b.x1 - 2, b.z1 - 2)); V.streue('lkw', 2, 1, 1, rechteck(b.x0 + 4, b.z0 + 4, b.x1 - 4, b.z1 - 4)); return; }
      // Gebäude: Mitte hoch, außen niedriger
      g.fillStyle = '#b8b5ad'; g.fillRect(b.x0 + 1, b.z0 + 1, blk - 2, blk - 2);
      var hoch = d <= 1 ? ['wolkenkratzer', 'hochhaus', 'rundturm', 'hochhaus'] : d <= 2 ? ['hochhaus', 'buero_hoch', 'buero_hoch', 'rundturm', 'buero'] : ['buero', 'buero_hoch', 'laden', 'reihenhaus', 'parkhaus'];
      var t1 = hoch[Math.floor(rnd() * hoch.length)];
      if (t1 === 'wolkenkratzer' || t1 === 'parkhaus') { V.setz(t1, b.cx, b.cz, Math.floor(rnd() * 4) * PI / 2, t1 === 'parkhaus' ? 1 : 0.95 + rnd() * 0.1); }
      else {
        [[-11, -11], [11, -11], [-11, 11], [11, 11]].forEach(function (q) {
          var t = hoch[Math.floor(rnd() * hoch.length)]; if (t === 'wolkenkratzer' || t === 'parkhaus') t = 'buero';
          var sk = t === 'hochhaus' || t === 'rundturm' ? 0.95 : 1;
          if (V.frei(b.cx + q[0], b.cz + q[1], 6)) V.setz(t, b.cx + q[0], b.cz + q[1], Math.floor(rnd() * 4) * PI / 2, sk * (0.9 + rnd() * 0.15));
        });
      }
      V.streue('baum', 3, 1.1, 1.4, rechteck(b.x0 + 2, b.z0 + 2, b.x1 - 2, b.z1 - 2));
      V.streue('auto', 3, 1, 1, rechteck(b.x0 + 2, b.z0 + 2, b.x1 - 2, b.z1 - 2));
    });
    strassenDinge(V, S, rnd, 2, { n: 140 + stufe * 20, typen: ['auto', 'auto', 'taxi', 'taxi', 'kleinwagen', 'lieferwagen', 'bus', 'lkw', 'feuerwehr'] });
    V.streue('haltestelle', 12, 1, 1, ueberall(B, T2));
    V.streue('werbetafel', 10, 1, 1.2, ueberall(B, T2));
    V.streue('kiosk', 10, 1, 1, ueberall(B, T2));
    V.streue('telefonzelle', 8, 1, 1, ueberall(B, T2));
    var lb = laubFarbe(st, rnd); if (lb != null) V.liste.forEach(function (o) { if (o.typ === 'baum' || o.typ === 'busch') o.farbe = laubFarbe(st, rnd); });
    return { groesse: [B, T2], boden: S.lw.c, objekte: V.liste, umland: 0x6b7077, glas: 0x8ec5f0 };
  } };

/* ---------- Hilfen für die neuen Welten ---------- */
function streueListe(V, liste, stufe, pos) {
  Object.keys(liste).forEach(function (t) { var e = liste[t]; V.streue(t, Math.round(e[0] * (1 + stufe * 0.15)), e[1], e[2], pos); });
}
function schnee(g, rnd, B, T2, n) { flecken(g, rnd, B, T2, n, ['#ffffff', '#f1f5f9', '#e2e8f0'], 2, 9, 0.75); }

/* ---------- 🚀 Mondbasis ---------- */
THEMEN.weltraum = { name: 'Base lunar', symbol: '🚀', r0: 0.6, zeit: 160, boss: 'riesenrakete', beta: 0.32, stimmungen: ['weltall'],
  bau: function (seed, st, stufe) {
    var rnd = zufall(seed), B = 170 + stufe * 12, T2 = B, V = new Verteiler(B, T2, rnd);
    var lw = leinwand(B, T2, 2048), g = lw.g;
    g.fillStyle = '#9b98a6'; g.fillRect(-B / 2, -T2 / 2, B, T2);
    flecken(g, rnd, B, T2, 320, ['#a9a6b3', '#8d8a98', '#b6b3c0', '#85828f'], 2, 10, 0.4);
    // farbige Staubfelder (bläulich und zart rosa), damit der Mond nicht nur grau ist
    flecken(g, rnd, B, T2, 26, ['#8f9bd0', '#b79ac8', '#9fb4d8'], 10, 24, 0.22);
    // Krater: dunkle Mulde, Schatten auf einer Seite, heller Rand auf der anderen
    var krater = [];
    function kraterMalen(kx, kz, kr, stark) {
      var gr = g.createRadialGradient(kx - kr * 0.25, kz - kr * 0.25, kr * 0.1, kx, kz, kr);
      gr.addColorStop(0, '#5a566e'); gr.addColorStop(0.7, '#7b778f'); gr.addColorStop(1, 'rgba(150,147,165,0.3)');
      g.fillStyle = gr; g.beginPath(); g.arc(kx, kz, kr, 0, PI * 2); g.fill();
      g.strokeStyle = 'rgba(55,50,72,' + (0.45 * stark) + ')'; g.lineWidth = Math.max(0.2, kr * 0.14); g.beginPath(); g.arc(kx + kr * 0.04, kz + kr * 0.04, kr * 0.9, PI * 1.05, PI * 1.75); g.stroke();
      g.strokeStyle = 'rgba(240,238,250,' + (0.9 * stark) + ')'; g.lineWidth = Math.max(0.25, kr * 0.15); g.beginPath(); g.arc(kx, kz, kr, PI * 0.0, PI * 0.85); g.stroke();
    }
    for (var i = 0; i < 46; i++) {
      var kx = (rnd() - 0.5) * B, kz = (rnd() - 0.5) * T2, kr = 1.5 + Math.pow(rnd(), 2) * 13;
      krater.push({ x: kx, z: kz, r: kr });
      kraterMalen(kx, kz, kr, 1);
    }
    for (var i2 = 0; i2 < 260; i2++) kraterMalen((rnd() - 0.5) * B, (rnd() - 0.5) * T2, 0.3 + rnd() * 1.1, 0.8);
    // Rover-Spuren
    g.strokeStyle = 'rgba(95,92,108,0.55)'; g.lineWidth = 0.35; g.setLineDash([0.4, 0.3]);
    for (var s = 0; s < 4; s++) {
      var y0 = (rnd() - 0.5) * T2 * 0.8, y1 = (rnd() - 0.5) * T2 * 0.8, c1 = (rnd() - 0.5) * T2, c2 = (rnd() - 0.5) * T2;
      [-0.9, 0.9].forEach(function (d) { g.beginPath(); g.moveTo(-B / 2, y0 + d); g.bezierCurveTo(-B * 0.2, c1 + d, B * 0.2, c2 + d, B / 2, y1 + d); g.stroke(); });
    }
    g.setLineDash([]);
    // Landeplätze
    var plaetze = [];
    for (var p = 0; p < 3; p++) {
      var px = (p - 1) * B * 0.3 + (rnd() - 0.5) * 10, pz = T2 * 0.28 + (rnd() - 0.5) * 10;
      plaetze.push({ x: px, z: pz });
      g.fillStyle = '#5d6272'; g.beginPath(); g.arc(px, pz, 9, 0, PI * 2); g.fill();
      g.strokeStyle = '#ffd23f'; g.lineWidth = 0.8; g.beginPath(); g.arc(px, pz, 7.5, 0, PI * 2); g.stroke();
      g.fillStyle = '#ffd23f'; g.beginPath();
      for (var k = 0; k <= 10; k++) { var a = -PI / 2 + k * PI / 5, rr = k % 2 ? 1.8 : 4.4; g.lineTo(px + Math.cos(a) * rr, pz + Math.sin(a) * rr); }
      g.fill();
    }
    // Basis-Platz
    g.fillStyle = '#7b808c'; g.fillRect(-B * 0.32, -T2 * 0.12, B * 0.3, T2 * 0.2);
    g.strokeStyle = '#ffd23f'; g.lineWidth = 0.5; g.strokeRect(-B * 0.32 + 1, -T2 * 0.12 + 1, B * 0.3 - 2, T2 * 0.2 - 2);
    V.setz('riesenrakete', B * 0.22, -T2 * 0.28, rnd() * PI, 1, { boss: true });
    V.streue('mondbasis', 2 + Math.min(1, stufe), 1.25, 1.5, rechteck(-B * 0.3, -T2 * 0.1, -B * 0.04, T2 * 0.06));
    V.streue('sternwarte', 2, 1.2, 1.4, ueberall(B * 0.8, T2 * 0.8));
    V.streue('mondbasis', 2, 1.2, 1.4, ueberall(B * 0.85, T2 * 0.85));
    plaetze.forEach(function (q, i) {
      if (i === 1) V.setz('landefaehre', q.x, q.z, rnd() * PI * 2, 1.6); else V.setz('rakete', q.x, q.z, rnd() * PI * 2, 2.3);
      V.streue('frachtkiste', 6, 0.7, 1, kreis(q.x, q.z, 12)); V.streue('tank', 3, 0.9, 1.1, kreis(q.x, q.z, 13));
    });
    V.streue('rakete', 8 + stufe, 1.2, 1.9, ueberall(B, T2));
    V.streue('ufo', 7 + stufe, 1.0, 1.6, ueberall(B, T2));
    V.streue('landefaehre', 4, 1.1, 1.4, ueberall(B, T2));
    V.streue('meteorit', 14, 1.2, 2.6, ueberall(B, T2));
    V.streue('rover', 12, 0.9, 1.2, ueberall(B, T2));
    V.streue('satschuessel', 18, 1.0, 1.4, ueberall(B, T2));
    V.streue('solarpanel', 14, 1, 1.2, rechteck(-B * 0.45, -T2 * 0.45, B * 0.1, T2 * 0.1));
    krater.forEach(function (k) { if (k.r > 6) V.streue('kristall', 6, 0.8, 1.4, kreis(k.x, k.z, k.r * 0.6)); });
    streueListe(V, { mondstein: [300, 0.45, 1.1], kristall: [150, 0.6, 1.1], frachtkiste: [70, 0.6, 1], tank: [40, 0.8, 1.1], satschuessel: [16, 0.9, 1.1], meteorit: [10, 0.6, 1] }, stufe, ueberall(B, T2));
    return { groesse: [B, T2], boden: lw.c, objekte: V.liste, umland: 0x8b8896, glas: 0x9db8ff };
  } };

/* ---------- 🧸 Kinderzimmer (das Zimmer ist riesig, das Loch klein wie eine Murmel) ---------- */
THEMEN.zimmer = { name: 'Cuarto de juegos', symbol: '🧩', r0: 0.5, zeit: 160, boss: 'spielburg', beta: 0.34, stimmungen: ['zimmer', 'nacht'],
  bau: function (seed, st, stufe) {
    var rnd = zufall(seed), B = 140 + stufe * 10, T2 = B, V = new Verteiler(B, T2, rnd);
    var lw = leinwand(B, T2, 2048), g = lw.g;
    // Holzdielen
    g.fillStyle = '#d6a66a'; g.fillRect(-B / 2, -T2 / 2, B, T2);
    for (var z = -T2 / 2; z < T2 / 2; z += 3.2) {
      g.fillStyle = 'rgba(120,70,30,0.35)'; g.fillRect(-B / 2, z, B, 0.12);
      for (var x = -B / 2 + rnd() * 20; x < B / 2; x += 14 + rnd() * 16) { g.fillRect(x, z, 0.12, 3.2); g.fillStyle = 'rgba(' + (150 + Math.floor(rnd() * 40)) + ',90,40,0.12)'; g.fillRect(x, z + 0.1, 12, 3); g.fillStyle = 'rgba(120,70,30,0.35)'; }
    }
    // runder Regenbogen-Teppich
    var tx = -B * 0.18, tz = T2 * 0.18, ringe = ['#ff8fab', '#ffc46b', '#fff27a', '#9ff59a', '#8fd3ff', '#c3a6ff'];
    g.fillStyle = 'rgba(90,50,20,0.22)'; g.beginPath(); g.arc(tx + 0.5, tz + 0.7, 27.4, 0, PI * 2); g.fill();     // weicher Schatten
    ringe.forEach(function (f, i) { g.fillStyle = f; g.beginPath(); g.arc(tx, tz, 26 - i * 4.2, 0, PI * 2); g.fill(); });
    for (var pb = 0; pb < 72; pb++) { var pa = pb / 72 * PI * 2; g.fillStyle = ringe[pb % ringe.length]; g.beginPath(); g.arc(tx + Math.cos(pa) * 26.6, tz + Math.sin(pa) * 26.6, 1.05, 0, PI * 2); g.fill(); }   // Bommel-Rand
    // Fransen links und rechts an einem rechteckigen Teppich
    function fransen(x0, z0, w, d, farbe) {
      g.strokeStyle = farbe; g.lineWidth = 0.28; g.lineCap = 'round'; g.beginPath();
      for (var fz = z0 + 0.5; fz < z0 + d - 0.3; fz += 0.75) { g.moveTo(x0, fz); g.lineTo(x0 - 1.5, fz + 0.15); g.moveTo(x0 + w, fz); g.lineTo(x0 + w + 1.5, fz - 0.15); }
      g.stroke(); g.lineCap = 'butt';
    }
    // Spielteppich mit Straßen
    var sx = B * 0.2, sz = -T2 * 0.16, sw = 44, sd = 34;
    g.fillStyle = 'rgba(90,50,20,0.22)'; g.fillRect(sx - sw / 2 + 0.6, sz - sd / 2 + 0.8, sw, sd);
    fransen(sx - sw / 2, sz - sd / 2, sw, sd, '#f3ead8');
    g.fillStyle = '#f3ead8'; g.fillRect(sx - sw / 2 - 0.6, sz - sd / 2 - 0.6, sw + 1.2, sd + 1.2);
    g.fillStyle = '#7ccf6a'; g.fillRect(sx - sw / 2, sz - sd / 2, sw, sd);
    g.fillStyle = '#5b6170'; g.fillRect(sx - sw / 2, sz - 2.5, sw, 5); g.fillRect(sx - 2.5, sz - sd / 2, 5, sd); g.fillRect(sx - sw / 2 + 3, sz - sd / 2 + 3, 4, sd - 6); g.fillRect(sx + sw / 2 - 7, sz - sd / 2 + 3, 4, sd - 6);
    g.strokeStyle = '#ffffff'; g.lineWidth = 0.3; g.setLineDash([1.2, 1.2]); g.beginPath(); g.moveTo(sx - sw / 2, sz); g.lineTo(sx + sw / 2, sz); g.moveTo(sx, sz - sd / 2); g.lineTo(sx, sz + sd / 2); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#4aa3ff'; g.beginPath(); g.ellipse(sx - 11, sz + 9, 6, 4, 0, 0, PI * 2); g.fill();
    [[sx + 10, sz + 9], [sx - 11, sz - 9], [sx + 10, sz - 9]].forEach(function (q, i) { g.fillStyle = ['#ff7a7a', '#ffd166', '#c084fc'][i]; g.fillRect(q[0] - 3, q[1] - 2.5, 6, 5); g.fillStyle = '#8b4a2b'; g.beginPath(); g.moveTo(q[0] - 3.6, q[1] - 2.5); g.lineTo(q[0], q[1] - 5.5); g.lineTo(q[0] + 3.6, q[1] - 2.5); g.fill(); });
    // Sternen-Teppich
    var stx = B * 0.22, stz = T2 * 0.3;
    g.fillStyle = 'rgba(90,50,20,0.22)'; g.fillRect(stx - 15.4, stz - 10.2, 32, 22);
    fransen(stx - 16, stz - 11, 32, 22, '#ffe9a6');
    g.fillStyle = '#ffd166'; g.fillRect(stx - 16.6, stz - 11.6, 33.2, 23.2);
    g.fillStyle = '#3b4ba8'; g.fillRect(stx - 16, stz - 11, 32, 22);
    g.fillStyle = '#ffe066';
    for (var n = 0; n < 16; n++) { var qx = stx - 14 + rnd() * 28, qz = stz - 9 + rnd() * 18, r = 0.6 + rnd() * 1.2; g.beginPath(); for (var k = 0; k <= 10; k++) { var a = -PI / 2 + k * PI / 5, rr = k % 2 ? r * 0.45 : r; g.lineTo(qx + Math.cos(a) * rr, qz + Math.sin(a) * rr); } g.fill(); }
    V.setz('spielburg', tx, tz, rnd() * PI * 2, 0.88, { boss: true });
    // Möbel am Rand
    var rand = function (f) { var s2 = Math.floor(rnd() * 4), u = (rnd() - 0.5) * (B - 30); return s2 === 0 ? { x: u, z: -T2 / 2 + f } : s2 === 1 ? { x: u, z: T2 / 2 - f } : s2 === 2 ? { x: -B / 2 + f, z: u } : { x: B / 2 - f, z: u }; };
    V.streue('bett', 1 + (stufe > 1 ? 1 : 0), 3.4, 3.6, function () { return rand(10); });
    V.streue('schrank', 2, 2.8, 3.1, function () { return rand(8); });
    V.streue('regal', 3, 2.8, 3.1, function () { return rand(6); });
    V.streue('tisch', 1, 3.3, 3.5, kreis(-B * 0.25, -T2 * 0.25, 12));
    V.streue('stuhl', 3, 3.3, 3.6, kreis(-B * 0.25, -T2 * 0.25, 16));
    V.streue('spielkiste', 3, 2.4, 2.9, function () { return rand(7); });
    V.streue('stehlampe', 2, 2.6, 3, function () { return rand(5); });
    V.streue('kissen', 8, 2, 3, kreis(tx, tz, 32));
    V.streue('baellebad', 3, 1.7, 2.1, ueberall(B * 0.85, T2 * 0.85));
    V.streue('puppenhaus', 3 + Math.min(1, stufe), 2.2, 2.6, function () { return rand(7); });
    V.streue('spielzelt', 3, 2.0, 2.4, ueberall(B * 0.85, T2 * 0.85));
    V.streue('sitzsack', 7, 1.6, 2.4, ueberall(B * 0.9, T2 * 0.9));
    V.streue('globus', 3, 2, 3, ueberall(B * 0.9, T2 * 0.9));
    V.streue('bauturm', 10, 1.2, 2.2, ueberall(B, T2));
    V.streue('roboter', 10, 1.2, 2.4, ueberall(B, T2));
    V.streue('ball', 10, 1.4, 2.6, ueberall(B, T2));
    V.streue('trommel', 6, 1.2, 1.8, ueberall(B, T2));
    V.streue('buch', 26, 1.1, 1.8, ueberall(B, T2));
    // Spielzeug-Autos auf dem Straßenteppich
    ['kleinwagen', 'auto', 'taxi', 'bus', 'feuerwehr', 'lieferwagen'].forEach(function (t) { V.streue(t, t === 'kleinwagen' ? 6 : 3, 0.24, 0.3, rechteck(sx - sw / 2 + 2, sz - sd / 2 + 2, sx + sw / 2 - 2, sz + sd / 2 - 2)); });
    // Spielzeug-Haufen
    for (var hh = 0; hh < 7; hh++) {
      var hx = (rnd() - 0.5) * B * 0.8, hz = (rnd() - 0.5) * T2 * 0.8;
      ['baustein', 'bauklotz', 'wuerfel', 'murmel', 'puzzleteil', 'kreisel', 'buntstift'].forEach(function (t) { V.streue(t, 4, 0.9, 1.3, kreis(hx, hz, 6)); });
    }
    streueListe(V, { baustein: [170, 0.85, 1.3], bauklotz: [140, 0.8, 1.5], murmel: [170, 0.8, 1.3], wuerfel: [90, 0.9, 1.4], puzzleteil: [110, 0.9, 1.3], buntstift: [90, 0.8, 1.05], kreisel: [50, 0.9, 1.5], keks: [30, 0.9, 1.1], apfel: [16, 0.9, 1.1], kleinwagen: [16, 0.24, 0.3] }, stufe, ueberall(B, T2));
    return { groesse: [B, T2], boden: lw.c, objekte: V.liste, umland: 0xc99760 };
  } };

/* ---------- 🏗️ Baustelle ---------- */
THEMEN.baustelle = { name: 'Construcción', symbol: '🏗️', r0: 0.6, zeit: 170, boss: 'riesenbagger', beta: 0.31,
  bau: function (seed, st, stufe) {
    var rnd = zufall(seed), B = 168 + stufe * 12, T2 = B, V = new Verteiler(B, T2, rnd);
    var lw = leinwand(B, T2, 2048), g = lw.g, gf = grasFarben(st), winter = st && st.gras === 'winter';
    g.fillStyle = '#a5845e'; g.fillRect(-B / 2, -T2 / 2, B, T2);
    flecken(g, rnd, B, T2, 300, ['#b39167', '#94744f', '#9e9a92', '#8a6a48'], 2, 10, 0.4);
    // Grasränder
    g.fillStyle = gf.grund; g.fillRect(-B / 2, -T2 / 2, B, 8); g.fillRect(-B / 2, T2 / 2 - 8, B, 8);
    // Straße quer durch
    g.fillStyle = '#bdb9b0'; g.fillRect(-B / 2, -7.2, B, 14.4);   // Gehweg
    g.fillStyle = '#5b6068'; g.fillRect(-B / 2, -5, B, 10);
    g.fillStyle = '#e9e7e1'; g.fillRect(-B / 2, -5.3, B, 0.35); g.fillRect(-B / 2, 4.95, B, 0.35);   // Bordstein
    g.strokeStyle = '#f1f1e6'; g.lineWidth = 0.35; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(-B / 2, 0); g.lineTo(B / 2, 0); g.stroke(); g.setLineDash([]);
    for (var zs = 0; zs < 7; zs++) { g.fillStyle = '#f4f4ef'; g.fillRect(B * 0.16, -4.3 + zs * 1.3, 4.5, 0.65); }   // Zebrastreifen
    // Baugrube: stufenweise tiefer (dunkler), Warnband rundherum, Pfützen unten
    var gx = -B * 0.38, gz = T2 * 0.1, gw = B * 0.3, gt = T2 * 0.22;
    ['#8a6a48', '#7a5c3d', '#6b4f33', '#5c432c', '#4f3925'].forEach(function (f, k) { g.fillStyle = f; g.fillRect(gx + k * 1.4, gz + k * 1.4, gw - k * 2.8, gt - k * 2.8); });
    g.lineWidth = 0.7; g.strokeStyle = '#facc15'; g.strokeRect(gx - 0.8, gz - 0.8, gw + 1.6, gt + 1.6);
    g.strokeStyle = '#1f1f1f'; g.setLineDash([1.1, 1.1]); g.strokeRect(gx - 0.8, gz - 0.8, gw + 1.6, gt + 1.6); g.setLineDash([]);
    for (var pf = 0; pf < 4; pf++) {
      var px2 = gx + 9 + rnd() * (gw - 18), pz2 = gz + 9 + rnd() * (gt - 18), prx = 2 + rnd() * 3, prz = 1.4 + rnd() * 2;
      g.fillStyle = 'rgba(96,122,140,0.9)'; g.beginPath(); g.ellipse(px2, pz2, prx, prz, rnd() * PI, 0, PI * 2); g.fill();
      g.fillStyle = 'rgba(220,235,245,0.45)'; g.beginPath(); g.ellipse(px2 - prx * 0.25, pz2 - prz * 0.3, prx * 0.4, prz * 0.18, 0.3, 0, PI * 2); g.fill();
    }
    g.fillStyle = '#c8c6c0'; g.fillRect(B * 0.08, T2 * 0.1, 30, 30); g.fillRect(B * 0.08 + 36, T2 * 0.1, 30, 30);
    // Kies-Felder
    for (var i = 0; i < 6; i++) { g.fillStyle = 'rgba(160,156,148,0.8)'; g.beginPath(); g.ellipse((rnd() - 0.5) * B * 0.8, -T2 * 0.1 - rnd() * T2 * 0.3, 6 + rnd() * 8, 4 + rnd() * 6, rnd() * PI, 0, PI * 2); g.fill(); }
    // Reifenspuren
    g.strokeStyle = 'rgba(70,50,32,0.22)'; g.lineWidth = 0.4; g.setLineDash([0.3, 0.25]);
    for (var s = 0; s < 6; s++) { var x0 = (rnd() - 0.5) * B, z0 = -T2 / 2, x1 = (rnd() - 0.5) * B; [-1.1, 1.1].forEach(function (d) { g.beginPath(); g.moveTo(x0 + d, z0); g.bezierCurveTo(x0 + d, z0 + T2 * 0.3, x1 + d, T2 * 0.2, x1 + d, T2 / 2); g.stroke(); }); }
    g.setLineDash([]);
    if (winter) schnee(g, rnd, B, T2, 260);
    V.setz('riesenbagger', -B * 0.23, T2 * 0.21, rnd() * PI * 2, 1, { boss: true });
    V.setz('rohbau', B * 0.08 + 15, T2 * 0.1 + 15, 0, 0.9); V.setz('rohbau', B * 0.08 + 51, T2 * 0.1 + 15, PI / 2, 0.82);
    V.setz('kran', B * 0.1, -T2 * 0.3, rnd() * PI * 2, 0.5);
    if (stufe > 0) V.setz('kran', -B * 0.3, -T2 * 0.3, rnd() * PI * 2, 0.45);
    V.streue('rohbau', 1 + (stufe > 1 ? 1 : 0), 0.75, 0.85, ueberall(B * 0.8, T2 * 0.8));
    V.streue('betonmischer', 3, 1, 1.05, ueberall(B * 0.9, T2 * 0.9));
    V.streue('lkw', 3, 1, 1, rechteck(-B / 2 + 8, -4, B / 2 - 8, 4), { ry: 0 });
    V.streue('bagger', 6 + stufe, 0.9, 1.15, ueberall(B * 0.9, T2 * 0.9));
    V.streue('radlader', 4, 1, 1.1, ueberall(B * 0.9, T2 * 0.9));
    V.streue('walze', 3, 1, 1, ueberall(B * 0.9, T2 * 0.9));
    V.streue('bauwagen', 4, 1, 1, ueberall(B * 0.9, T2 * 0.9));
    V.streue('container', 6, 1, 1.1, ueberall(B * 0.9, T2 * 0.9));
    V.streue('dixi', 5, 1, 1, ueberall(B * 0.9, T2 * 0.9));
    V.streue('lieferwagen', 3, 1, 1, ueberall(B * 0.9, T2 * 0.9));
    V.streue('sandhaufen', 14, 1.2, 2.8, ueberall(B, T2));
    V.streue('rohr', 20, 0.8, 1.2, ueberall(B, T2));
    V.streue('kabeltrommel', 14, 0.9, 1.5, ueberall(B, T2));
    V.streue('ziegelstapel', 24, 1, 1.15, ueberall(B, T2));
    V.streue('palette', 20, 1, 1.15, ueberall(B, T2));
    V.streue('absperrung', 22, 1, 1.1, ueberall(B, T2));
    V.streue('baum', 10, 1.3, 1.8, rechteck(-B / 2 + 2, -T2 / 2 + 1, B / 2 - 2, -T2 / 2 + 7));
    V.streue('baum', 10, 1.3, 1.8, rechteck(-B / 2 + 2, T2 / 2 - 7, B / 2 - 2, T2 / 2 - 1));
    streueListe(V, { ziegel: [240, 0.9, 1.3], helm: [80, 0.9, 1.2], werkzeugkiste: [60, 0.9, 1.15], leitkegel: [120, 0.9, 1.2], eimer: [50, 0.9, 1.1], schubkarre: [20, 1, 1.1], holzkiste: [24, 0.9, 1.1], fass: [20, 0.9, 1.1], stein: [40, 0.6, 1.4], sandhaufen: [20, 0.5, 0.9], busch: [12, 0.8, 1.2] }, stufe, ueberall(B, T2));
    var lb = laubFarbe(st, rnd); if (lb != null) V.liste.forEach(function (o) { if (o.typ === 'baum' || o.typ === 'busch') o.farbe = laubFarbe(st, rnd); });
    return { groesse: [B, T2], boden: lw.c, objekte: V.liste, umland: gf.umland };
  } };

/* ---------- 🎄 Weihnachtsmarkt ---------- */
THEMEN.weihnacht = { name: 'Mercado navideño', symbol: '🎄', r0: 0.6, zeit: 160, boss: 'riesenbaum', beta: 0.32, stimmungen: ['winter', 'nacht'],
  bau: function (seed, st, stufe) {
    var rnd = zufall(seed), B = 160 + stufe * 12, T2 = B, V = new Verteiler(B, T2, rnd);
    var lw = leinwand(B, T2, 2048), g = lw.g;
    // Pflaster
    // Pflaster in warmen Tönen (Sandstein + ein paar rötliche Steine)
    g.fillStyle = '#7d6b5e'; g.fillRect(-B / 2, -T2 / 2, B, T2);
    for (var z = -T2 / 2; z < T2 / 2; z += 0.95) for (var x = -B / 2 - rnd(); x < B / 2;) {
      var bw = 0.7 + rnd() * 0.5, v = Math.floor(rnd() * 22), rot = rnd() < 0.12;
      g.fillStyle = rot ? 'rgb(' + (160 + v) + ',' + (104 + v) + ',' + (88 + v) + ')' : 'rgb(' + (158 + v) + ',' + (142 + v) + ',' + (124 + v) + ')';
      g.beginPath(); if (g.roundRect) g.roundRect(x + 0.06, z + 0.06, bw - 0.12, 0.83, 0.18); else g.rect(x + 0.06, z + 0.06, bw - 0.12, 0.83); g.fill();
      x += bw;
    }
    // Schnee (nur stellenweise – das Pflaster soll man noch sehen), am Rand dicker
    flecken(g, rnd, B, T2, 120, ['#ffffff', '#f1f5f9', '#e2e8f0'], 1.5, 5, 0.55);
    g.fillStyle = '#f4f7fb'; g.fillRect(-B / 2, -T2 / 2, B, 8); g.fillRect(-B / 2, T2 / 2 - 8, B, 8); g.fillRect(-B / 2, -T2 / 2, 8, T2); g.fillRect(B / 2 - 8, -T2 / 2, 8, T2);
    // Platz mit Stern-Muster (etwas nach hinten, damit man nicht direkt unter dem Riesenbaum startet)
    var mx = 0, mz = -T2 * 0.14;
    // roter Läufer als Rundweg zwischen den beiden Budenringen, mit goldener Borte
    var lr = 48 + stufe * 3;
    g.lineWidth = 3.6; g.strokeStyle = '#d4a63a'; g.beginPath(); g.arc(mx, mz, lr, 0, PI * 2); g.stroke();
    g.lineWidth = 3; g.strokeStyle = '#a8241c'; g.beginPath(); g.arc(mx, mz, lr, 0, PI * 2); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(mx, mz, 24, 0, PI * 2); g.fill();
    g.fillStyle = 'rgba(214,170,80,0.85)'; g.beginPath();
    for (var k = 0; k <= 16; k++) { var a = -PI / 2 + k * PI / 8, rr = k % 2 ? 9 : 22; g.lineTo(mx + Math.cos(a) * rr, mz + Math.sin(a) * rr); } g.fill();
    V.setz('riesenbaum', mx, mz, rnd() * PI, 1, { boss: true });
    // Budengassen im Kreis
    var buden = [];
    for (var r = 0; r < 2; r++) {
      var rad = 36 + r * 24 + stufe * 3, n = 10 + r * 6;
      for (var i = 0; i < n; i++) { if (rnd() < 0.18) continue; var a2 = i / n * PI * 2 + r * 0.2, bx = mx + Math.cos(a2) * rad, bz = mz + Math.sin(a2) * rad; if (V.frei(bx, bz, 3)) { V.setz('marktstand', bx, bz, -a2 - PI / 2, 1.2 + rnd() * 0.15); buden.push({ x: bx, z: bz }); } }
    }
    V.streue('karussell', 2, 1.1, 1.3, ueberall(B * 0.8, T2 * 0.8));
    V.streue('pyramide', 3, 1.2, 1.6, ueberall(B * 0.8, T2 * 0.8));
    V.streue('kirche', 1, 0.9, 1, rechteck(-B * 0.45, -T2 * 0.45, -B * 0.3, -T2 * 0.3));
    ['haus_rot', 'haus_braun', 'haus_grau', 'reihenhaus'].forEach(function (t) { V.streue(t, 3, 0.9, 1, function (rr) { var s2 = Math.floor(rr() * 4), u = (rr() - 0.5) * (B - 30); return s2 === 0 ? { x: u, z: -T2 / 2 + 9 } : s2 === 1 ? { x: u, z: T2 / 2 - 9 } : s2 === 2 ? { x: -B / 2 + 9, z: u } : { x: B / 2 - 9, z: u }; }); });
    buden.forEach(function (b) {
      // warmer Lichtschein vor jeder Bude
      var lg = g.createRadialGradient(b.x, b.z, 0, b.x, b.z, 7); lg.addColorStop(0, 'rgba(255,214,120,0.55)'); lg.addColorStop(1, 'rgba(255,214,120,0)');
      g.fillStyle = lg; g.beginPath(); g.arc(b.x, b.z, 7, 0, PI * 2); g.fill();
      V.streue('tasse', 2, 1.5, 2.2, kreis(b.x, b.z, 5)); V.streue('plaetzchen', 3, 1, 1.3, kreis(b.x, b.z, 5)); V.streue('lebkuchenherz', 2, 1, 1.4, kreis(b.x, b.z, 5));
      V.streue('paeckchen', 2, 1, 2.2, kreis(b.x, b.z, 6)); V.streue('kerze', 2, 1.6, 2.4, kreis(b.x, b.z, 5)); V.streue('bank', rnd() < 0.3 ? 1 : 0, 1, 1, kreis(b.x, b.z, 7));
    });
    V.streue('weihnachtsstern', 16, 1, 1.25, ueberall(B * 0.95, T2 * 0.95));
    V.streue('christbaum', 22 + stufe * 2, 1.4, 3.0, ueberall(B, T2));
    V.streue('tanne', 14, 1.4, 2.4, ueberall(B, T2));
    V.streue('schneemann', 14, 1.1, 2.2, ueberall(B, T2));
    V.streue('schlitten', 10, 1, 1.4, ueberall(B, T2));
    V.streue('schneehaufen', 26, 1, 2.4, ueberall(B, T2));
    V.streue('laterne', 14, 1, 1, ueberall(B, T2));
    streueListe(V, { plaetzchen: [190, 0.85, 1.3], christbaumkugel: [180, 0.8, 1.25], kerze: [70, 1.4, 2.2], paeckchen: [110, 0.9, 1.9], tasse: [60, 1.4, 2.1], lebkuchenherz: [80, 0.9, 1.4], schneehaufen: [30, 0.5, 0.9], tanne: [10, 0.5, 0.9] }, stufe, ueberall(B, T2));
    V.liste.forEach(function (o) { if (o.typ === 'tanne') o.farbe = 0x2e7d32; });
    return { groesse: [B, T2], boden: lw.c, objekte: V.liste, umland: 0xeef2f7 };
  } };

/* ---------- 💎 Schatzkammer (Bonus-Level nach jedem 3. Level: 75 Sekunden, jeder Schatz bringt Taler) ---------- */
L.STIMMUNGEN.schatz = { name: 'Cueva del tesoro', himmel: 0x2a1840, nacht: 0.35, laub: null };
THEMEN.schatz = { name: 'Cámara del tesoro', symbol: '💎', r0: 0.55, zeit: 90, boss: 'riesentruhe', beta: 0.33, stimmungen: ['schatz'], bonus: true,
  bau: function (seed, st, stufe) {
    var rnd = zufall(seed), B = 112 + stufe * 10, T2 = B, V = new Verteiler(B, T2, rnd);
    var lw = leinwand(B, T2, 2048), g = lw.g;
    // dunkle, leicht lila Steinplatten
    g.fillStyle = '#2c2238'; g.fillRect(-B / 2, -T2 / 2, B, T2);
    for (var zr = 0, z = -T2 / 2; z < T2 / 2; z += 2.4, zr++) for (var x = -B / 2 - (zr % 2) * 1.2; x < B / 2; x += 2.4) {
      var v = Math.floor(rnd() * 20); g.fillStyle = 'rgb(' + (74 + v) + ',' + (60 + v) + ',' + (92 + v) + ')';
      g.beginPath(); if (g.roundRect) g.roundRect(x + 0.1, z + 0.1, 2.2, 2.2, 0.25); else g.rect(x + 0.1, z + 0.1, 2.2, 2.2); g.fill();
    }
    // rote Teppiche mit Goldborte, als Kreuz durch die Halle
    function teppich(x0, z0, w, d) {
      g.fillStyle = '#d4a63a'; g.fillRect(x0 - 0.6, z0 - 0.6, w + 1.2, d + 1.2); g.fillStyle = '#9f1d2b'; g.fillRect(x0, z0, w, d);
      g.strokeStyle = 'rgba(255,215,120,0.75)'; g.lineWidth = 0.22; g.strokeRect(x0 + 0.9, z0 + 0.9, w - 1.8, d - 1.8);
    }
    teppich(-3, -T2 * 0.46, 6, T2 * 0.92); teppich(-B * 0.46, T2 * 0.02, B * 0.92, 6);
    // runder Schatz-Platz in der Mitte (dort steht die Riesen-Truhe)
    var mx = 0, mz = -T2 * 0.2;
    var lg = g.createRadialGradient(mx, mz, 0, mx, mz, 30); lg.addColorStop(0, 'rgba(255,214,100,0.55)'); lg.addColorStop(1, 'rgba(255,214,100,0)');
    g.fillStyle = lg; g.beginPath(); g.arc(mx, mz, 30, 0, PI * 2); g.fill();
    g.strokeStyle = '#d4a63a'; g.lineWidth = 0.6; g.beginPath(); g.arc(mx, mz, 17, 0, PI * 2); g.stroke(); g.beginPath(); g.arc(mx, mz, 15.8, 0, PI * 2); g.stroke();
    // gemalte Münzen auf dem Boden – überall glitzert es
    for (var i = 0; i < 1400; i++) { var cx = (rnd() - 0.5) * B, cz = (rnd() - 0.5) * T2; g.fillStyle = rnd() < 0.5 ? '#e9b949' : '#c9962e'; g.beginPath(); g.ellipse(cx, cz, 0.24, 0.17, rnd() * PI, 0, PI * 2); g.fill(); }
    // leuchtende Kristall-Ecken
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (e) {
      var ex = e[0] * (B / 2 - 8), ez = e[1] * (T2 / 2 - 8);
      var kg = g.createRadialGradient(ex, ez, 0, ex, ez, 14); kg.addColorStop(0, 'rgba(160,110,255,0.5)'); kg.addColorStop(1, 'rgba(160,110,255,0)');
      g.fillStyle = kg; g.beginPath(); g.arc(ex, ez, 14, 0, PI * 2); g.fill();
      V.streue('kristall', 9, 1.6, 3.2, kreis(ex, ez, 9));
    });
    V.setz('riesentruhe', mx, mz, rnd() * 0.6 - 0.3, 1, { boss: true });
    for (var s = 0; s < 8; s++) { var a = s / 8 * PI * 2 + PI / 8; V.setz('saeule', mx + Math.cos(a) * 22, mz + Math.sin(a) * 22, 0, 1.7 + (s % 2) * 0.25); }
    V.streue('thron', 2 + Math.min(1, stufe), 1.5, 1.9, rechteck(-B * 0.4, -T2 * 0.44, B * 0.4, -T2 * 0.36));
    V.streue('offenetruhe', 4, 1.5, 2.4, ueberall(B * 0.85, T2 * 0.85));
    V.streue('schatztruhe', 14, 0.9, 2.6, ueberall(B * 0.9, T2 * 0.9));
    V.streue('schatzhaufen', 10, 0.8, 1.6, ueberall(B * 0.9, T2 * 0.9));
    V.streue('saeule', 6, 1.1, 1.5, ueberall(B * 0.9, T2 * 0.9));
    V.streue('barrenstapel', 20, 0.9, 1.5, ueberall(B * 0.95, T2 * 0.95));
    V.streue('vase', 24, 0.9, 1.7, ueberall(B * 0.95, T2 * 0.95));
    V.streue('krone', 30, 0.8, 1.4, ueberall(B * 0.95, T2 * 0.95));
    V.streue('pokal', 40, 0.8, 1.5, ueberall(B * 0.95, T2 * 0.95));
    V.streue('kristall', 30, 0.9, 1.6, ueberall(B * 0.95, T2 * 0.95));
    streueListe(V, { goldbarren: [140, 0.8, 1.2], muenzstapel: [140, 0.8, 1.25], edelstein: [260, 0.8, 1.35], muenze: [420, 0.9, 1.25] }, stufe, ueberall(B * 0.98, T2 * 0.98));
    return { groesse: [B, T2], boden: lw.c, objekte: V.liste, umland: 0x1f1630, wetter: 'goldstaub' };
  } };

/* ---------- 🛝 Spielplatz: Kieswege, Sand, bunte Fallschutz-Matten, Hüpfkästchen – hinten der Riesen-Kletterturm ---------- */
THEMEN.spielplatz = { name: 'Parque infantil', symbol: '🛝', r0: 0.5, zeit: 160, boss: 'riesenturm', beta: 0.33,
  bau: function (seed, st, stufe) {
    var rnd = zufall(seed), B = 150 + stufe * 10, T2 = B, V = new Verteiler(B, T2, rnd), gf = grasFarben(st), winter = st && st.gras === 'winter';
    var lw = leinwand(B, T2, 2048), g = lw.g;
    g.fillStyle = gf.grund; g.fillRect(-B / 2, -T2 / 2, B, T2);
    flecken(g, rnd, B, T2, 240, gf.fl, 2, 9, 0.35);
    var SAND = winter ? '#e9eef3' : '#ecd49a', SANDR = winter ? '#cfd9e2' : '#d4b878', MATTE = ['#e07a5f', '#5fa8d3', '#81b29a', '#f2cc8f'];
    // Kieswege: ein großer Ring + vier Wege zu den Toren
    function wege(breite, farbe) {
      g.strokeStyle = farbe; g.lineWidth = breite; g.lineCap = 'round';
      g.beginPath(); g.ellipse(0, 0, B * 0.31, T2 * 0.31, 0, 0, PI * 2); g.stroke();
      g.beginPath(); g.moveTo(0, T2 * 0.31); g.lineTo(0, T2 / 2); g.moveTo(0, -T2 * 0.31); g.lineTo(0, -T2 / 2); g.moveTo(-B * 0.31, 0); g.lineTo(-B / 2, 0); g.moveTo(B * 0.31, 0); g.lineTo(B / 2, 0); g.moveTo(0, T2 * 0.31); g.lineTo(0, T2 * 0.02); g.stroke();
    }
    wege(6.6, winter ? '#c5ced8' : '#cdb68a'); wege(5.6, winter ? '#dfe6ec' : '#e6d3a8');
    for (var k = 0; k < 900; k++) { var ka = rnd() * PI * 2, kr = 0.31 + (rnd() - 0.5) * 0.03; g.fillStyle = 'rgba(120,100,70,0.22)'; g.fillRect(Math.cos(ka) * B * kr, Math.sin(ka) * T2 * kr, 0.25, 0.25); }
    // Spielbereiche: Sand (rund) und weiche Matten (eckig)
    function sand(x, z, rx, rz) {
      g.fillStyle = SANDR; g.beginPath(); g.ellipse(x, z, rx + 0.8, rz + 0.8, 0, 0, PI * 2); g.fill(); g.fillStyle = SAND; g.beginPath(); g.ellipse(x, z, rx, rz, 0, 0, PI * 2); g.fill();
      for (var s3 = 0; s3 < rx * rz * 0.8; s3++) { var sa3 = rnd() * PI * 2, sd3 = Math.sqrt(rnd()); g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.25)' : 'rgba(150,110,50,0.13)'; g.beginPath(); g.arc(x + Math.cos(sa3) * rx * sd3, z + Math.sin(sa3) * rz * sd3, 0.12 + rnd() * 0.25, 0, PI * 2); g.fill(); }
    }
    function matte(x, z, w, d, f) {
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x - w / 2 + 0.4, z - d / 2 + 0.4, w, d);
      g.fillStyle = f; g.fillRect(x - w / 2, z - d / 2, w, d);
      g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 0.1;
      for (var mx = x - w / 2; mx <= x + w / 2 + 0.01; mx += 1.5) { g.beginPath(); g.moveTo(mx, z - d / 2); g.lineTo(mx, z + d / 2); g.stroke(); }
      for (var mz = z - d / 2; mz <= z + d / 2 + 0.01; mz += 1.5) { g.beginPath(); g.moveTo(x - w / 2, mz); g.lineTo(x + w / 2, mz); g.stroke(); }
    }
    var bx = 0, bz = -T2 * 0.3;
    sand(bx, bz, 17, 14);                                         // Turm-Sandplatz
    var zA = { x: -B * 0.27, z: -T2 * 0.04 }, zB = { x: B * 0.27, z: -T2 * 0.04 }, zC = { x: -B * 0.2, z: T2 * 0.3 }, zD = { x: B * 0.21, z: T2 * 0.29 }, zE = { x: -B * 0.33, z: -T2 * 0.33 }, zF = { x: B * 0.33, z: -T2 * 0.33 };
    matte(zA.x, zA.z, 16, 13, MATTE[0]);                           // Schaukeln
    sand(zB.x, zB.z, 10, 9);                                       // Rutschen + Klettern
    sand(zC.x, zC.z, 11, 8);                                       // Sandkästen
    matte(zD.x, zD.z, 15, 12, MATTE[1]);                           // Trampolin, Wippen, Drehscheibe
    matte(zE.x, zE.z, 9, 8, MATTE[2]); matte(zF.x, zF.z, 9, 8, MATTE[3]);
    // Hüpfkästchen auf dem Weg zum Start (mit Kreide gemalt)
    g.strokeStyle = 'rgba(255,255,255,0.92)'; g.lineWidth = 0.18;
    var hz = T2 * 0.115, reihen = [1, 2, 1, 2, 1];
    reihen.forEach(function (n2, i) {
      var fz = hz - i * 1.6;
      if (n2 === 1) g.strokeRect(-0.8, fz - 0.8, 1.6, 1.6); else { g.strokeRect(-1.6, fz - 0.8, 1.6, 1.6); g.strokeRect(0, fz - 0.8, 1.6, 1.6); }
    });
    g.beginPath(); g.arc(0, hz - reihen.length * 1.6 + 0.8, 1.6, PI, PI * 2); g.closePath(); g.stroke();   // oben der „Himmel“
    // Kreide-Bilder: Sonne, Blume, Herz – bunt auf den Wegen
    function sonne(x, z) { g.strokeStyle = '#ffd43b'; g.lineWidth = 0.25; g.beginPath(); g.arc(x, z, 1.1, 0, PI * 2); g.stroke(); for (var s2 = 0; s2 < 8; s2++) { var sa = s2 * PI / 4; g.beginPath(); g.moveTo(x + Math.cos(sa) * 1.5, z + Math.sin(sa) * 1.5); g.lineTo(x + Math.cos(sa) * 2.2, z + Math.sin(sa) * 2.2); g.stroke(); } }
    function blume(x, z) { g.strokeStyle = '#ff8fab'; g.lineWidth = 0.22; for (var b2 = 0; b2 < 5; b2++) { var ba = b2 * PI * 0.4; g.beginPath(); g.arc(x + Math.cos(ba) * 0.75, z + Math.sin(ba) * 0.75, 0.5, 0, PI * 2); g.stroke(); } g.strokeStyle = '#69db7c'; g.beginPath(); g.moveTo(x, z + 0.8); g.lineTo(x, z + 2.4); g.stroke(); }
    function herzK(x, z) { g.strokeStyle = '#74c0fc'; g.lineWidth = 0.22; g.beginPath(); g.moveTo(x, z + 0.9); g.bezierCurveTo(x - 1.6, z - 0.2, x - 0.8, z - 1.3, x, z - 0.4); g.bezierCurveTo(x + 0.8, z - 1.3, x + 1.6, z - 0.2, x, z + 0.9); g.stroke(); }
    sonne(-B * 0.31 * 0.71, T2 * 0.31 * 0.71); blume(B * 0.31 * 0.71, T2 * 0.31 * 0.71 - 1); herzK(-B * 0.31 * 0.71, -T2 * 0.31 * 0.71); sonne(B * 0.31 * 0.71, -T2 * 0.31 * 0.71); blume(-B * 0.4, 0.5); herzK(B * 0.4, 0.5);
    // 👑 Riesen-Kletterturm hinten auf dem großen Sandplatz
    V.setz('riesenturm', bx, bz, rnd() * 0.5 - 0.25, 1, { boss: true });
    // Spielgeräte in ihren Bereichen
    V.streue('schaukel', 2, 1, 1.05, rechteck(zA.x - 5, zA.z - 3, zA.x + 5, zA.z + 3), { ry: 0 });
    V.streue('federwippe', 3, 1, 1.15, kreis(zA.x, zA.z, 6));
    V.streue('klettergeruest', 1, 1, 1.1, kreis(zB.x, zB.z, 3));
    V.streue('rutsche', 2, 1, 1.1, kreis(zB.x, zB.z, 7));
    V.streue('spielhaus', 1, 1, 1.05, kreis(zB.x, zB.z, 7));
    V.streue('sandkasten', 3, 1, 1.15, rechteck(zC.x - 8, zC.z - 5, zC.x + 8, zC.z + 5));
    V.streue('drehscheibe', 1, 1, 1.1, kreis(zD.x, zD.z, 2));
    V.streue('trampolin', 2, 1, 1.1, kreis(zD.x, zD.z, 6));
    V.streue('wippe', 2, 1, 1.05, kreis(zD.x, zD.z, 6.5));
    V.streue('tischtennis', 1, 1, 1, kreis(zE.x, zE.z, 2)); V.streue('tischtennis', 1, 1, 1, kreis(zF.x, zF.z, 2));
    V.streue('federwippe', 2, 1, 1.15, kreis(zE.x, zE.z, 4)); V.streue('federwippe', 2, 1, 1.15, kreis(zF.x, zF.z, 4));
    V.streue('spielhaus', 1 + Math.min(1, stufe), 1, 1.05, ueberall(B * 0.8, T2 * 0.8));
    V.streue('rutsche', 1 + Math.min(1, stufe), 1, 1.1, ueberall(B * 0.8, T2 * 0.8));
    V.streue('schaukel', 1, 1, 1.05, ueberall(B * 0.8, T2 * 0.8), { ry: PI / 2 });
    V.streue('kiosk', 1, 1, 1, kreis(B * 0.36, T2 * 0.06, 3));
    V.streue('eiswagen', 2, 1, 1, ueberall(B * 0.7, T2 * 0.7));
    // Bänke, Mülleimer, Laternen am Weg-Ring
    for (var bi = 0; bi < 14; bi++) {
      var ba2 = bi / 14 * PI * 2 + 0.2, rr = 0.31 + 0.035;
      var px = Math.cos(ba2) * B * rr, pz = Math.sin(ba2) * T2 * rr, art = bi % 3 === 0 ? 'laterne' : bi % 3 === 1 ? 'bank' : 'muelltonne';
      if (V.frei(px, pz, 1.2)) V.setz(art, px, pz, -ba2 - PI / 2, 1);
    }
    // Bäume + Büsche am Rand (Schatten-Plätze), Zaun mit Toren
    V.streue('baum', 10 + stufe, 2.6, 3.4, function (r) { var e = Math.floor(r() * 4), t = (r() - 0.5) * 0.9; return e === 0 ? { x: t * B, z: -T2 * 0.44 } : e === 1 ? { x: t * B, z: T2 * 0.44 } : e === 2 ? { x: -B * 0.44, z: t * T2 } : { x: B * 0.44, z: t * T2 }; });
    V.streue('baum', 4, 2.4, 3, ueberall(B * 0.75, T2 * 0.75));
    V.streue('busch', 22, 1.8, 2.8, ueberall(B * 0.95, T2 * 0.95));
    for (var x = -B / 2 + 6; x < B / 2 - 6; x += 10.5) { if (Math.abs(x) > 6 && rnd() < 0.9) { V.setz('zaun', x, -T2 / 2 + 3, 0, 2.5); V.setz('zaun', x, T2 / 2 - 3, 0, 2.5); } }
    // Kleinkram: Kreide, Förmchen, Frisbees, Bobbycars, Drachen, Eimer + Schaufeln, Bälle, Naschzeug
    V.streue('bobbycar', 24, 1, 1.2, ueberall(B * 0.9, T2 * 0.9));
    V.streue('drachen', 16, 1, 1.25, ueberall(B * 0.9, T2 * 0.9));
    V.streue('ball', 30, 1, 2.2, ueberall(B * 0.95, T2 * 0.95));
    V.streue('roller', 6, 1, 1.1, ueberall(B * 0.9, T2 * 0.9)); V.streue('fahrrad', 5, 0.42, 0.45, ueberall(B * 0.9, T2 * 0.9));
    [[zC, 11, 8], [zB, 10, 9], [{ x: bx, z: bz }, 17, 14]].forEach(function (q) { V.streue('eimer', 10, 0.9, 1.2, kreis(q[0].x, q[0].z, q[1])); V.streue('schaufel', 10, 0.9, 1.2, kreis(q[0].x, q[0].z, q[1])); V.streue('foermchen', 30, 0.9, 1.3, kreis(q[0].x, q[0].z, q[1])); });
    var klein = { kreide: 170, foermchen: 90, frisbee: 40, eistuete: 30, keks: 60, bonbon: 60, apfel: 40, banane: 20, becher: 20, flasche: 16, muffin: 20, blume: 160, beere: 90 };
    Object.keys(klein).forEach(function (t) { if (L.TYPEN[t]) V.streue(t, Math.round(klein[t] * (1 + stufe * 0.15)), 0.85, 1.25, ueberall(B * 0.96, T2 * 0.96)); });
    var lb = laubFarbe(st, rnd); if (lb != null) V.liste.forEach(function (o) { if (o.typ === 'baum' || o.typ === 'busch') o.farbe = laubFarbe(st, rnd); });
    return { groesse: [B, T2], boden: lw.c, objekte: V.liste, umland: gf.umland };
  } };

/* ---------- 🛒 Supermarkt: Regal-Gänge, Obst-Ecke, Bäckerei, Kühltruhen, Kassen – und draußen der Parkplatz ---------- */
THEMEN.supermarkt = { name: 'Supermercado', symbol: '🛒', r0: 0.5, zeit: 160, boss: 'riesenwagen', beta: 0.33, stimmungen: ['zimmer', 'nacht'],
  bau: function (seed, st, stufe) {
    var rnd = zufall(seed), B = 150 + stufe * 10, T2 = B, V = new Verteiler(B, T2, rnd);
    var lw = leinwand(B, T2, 2048), g = lw.g, vorn = T2 * 0.29, F2 = 2.5;
    // Fliesen innen
    g.fillStyle = '#ebe7df'; g.fillRect(-B / 2, -T2 / 2, B, vorn + T2 / 2);
    for (var fx = -B / 2; fx < B / 2; fx += F2) for (var fz = -T2 / 2; fz < vorn; fz += F2) { var w = rnd(); if (w < 0.45) { g.fillStyle = w < 0.22 ? 'rgba(255,255,255,0.45)' : 'rgba(150,140,125,0.10)'; g.fillRect(fx, fz, F2, F2); } }
    // Abteilungen: Obst & Gemüse (grün), Bäckerei (warm), Getränke (blau), Kassen-Streifen
    function feld(x0, z0, x1, z1, f, rand) { g.fillStyle = f; g.fillRect(x0, z0, x1 - x0, z1 - z0); g.strokeStyle = rand; g.lineWidth = 0.6; g.strokeRect(x0 + 0.3, z0 + 0.3, x1 - x0 - 0.6, z1 - z0 - 0.6); }
    feld(B * 0.17, -T2 * 0.47, B * 0.47, T2 * 0.02, 'rgba(129,199,132,0.35)', 'rgba(56,142,60,0.6)');
    feld(-B * 0.47, -T2 * 0.47, -B * 0.2, -T2 * 0.33, 'rgba(255,183,77,0.32)', 'rgba(230,126,34,0.55)');
    feld(B * 0.2, T2 * 0.06, B * 0.47, T2 * 0.18, 'rgba(100,181,246,0.3)', 'rgba(30,136,229,0.55)');
    g.strokeStyle = 'rgba(140,130,115,0.32)'; g.lineWidth = 0.07; g.beginPath();
    for (var lx = -B / 2; lx <= B / 2; lx += F2) { g.moveTo(lx, -T2 / 2); g.lineTo(lx, vorn); }
    for (var lz = -T2 / 2; lz <= vorn; lz += F2) { g.moveTo(-B / 2, lz); g.lineTo(B / 2, lz); }
    g.stroke();
    // Pfeile im Hauptgang (zeigen nach hinten zum Riesen-Wagen)
    g.fillStyle = 'rgba(255,193,7,0.55)';
    for (var pz = T2 * 0.1; pz > -T2 * 0.3; pz -= 9) { g.beginPath(); g.moveTo(-B * 0.16, pz - 2.4); g.lineTo(-B * 0.16 + 1.6, pz); g.lineTo(-B * 0.16 + 0.6, pz); g.lineTo(-B * 0.16 + 0.6, pz + 2); g.lineTo(-B * 0.16 - 0.6, pz + 2); g.lineTo(-B * 0.16 - 0.6, pz); g.lineTo(-B * 0.16 - 1.6, pz); g.fill(); }
    // vorne: Gehweg, Eingangs-Matte, Parkplatz mit Linien
    g.fillStyle = '#cfcac0'; g.fillRect(-B / 2, vorn, B, 4);
    g.fillStyle = '#767b84'; g.fillRect(-B / 2, vorn + 4, B, T2 / 2 - vorn - 4);
    for (var f2 = 0; f2 < 260; f2++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'; g.fillRect((rnd() - 0.5) * B, vorn + 4 + rnd() * (T2 / 2 - vorn - 4), 0.6 + rnd(), 0.6 + rnd()); }
    g.fillStyle = '#e8590c'; g.fillRect(-B / 2, vorn - 0.9, B, 0.9); g.fillStyle = '#ffd43b'; g.fillRect(-B / 2, vorn - 1.2, B, 0.3);   // Laden-Front
    g.fillStyle = '#3d3f48'; g.fillRect(-6, vorn - 1.5, 12, 4);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 0.18;
    var reihe1 = vorn + 9, reihe2 = T2 / 2 - 6;
    for (var px = -B / 2 + 3; px <= B / 2 - 3; px += 4.5) { g.beginPath(); g.moveTo(px, reihe1 - 3.5); g.lineTo(px, reihe1 + 3.5); g.moveTo(px, reihe2 - 3.5); g.lineTo(px, reihe2 + 3.5); g.stroke(); }
    g.setLineDash([1.6, 1.2]); g.beginPath(); g.moveTo(-B / 2, (reihe1 + reihe2) / 2); g.lineTo(B / 2, (reihe1 + reihe2) / 2); g.stroke(); g.setLineDash([]);
    // 👑 Riesen-Einkaufswagen ganz hinten
    V.setz('riesenwagen', -B * 0.02, -T2 * 0.36, rnd() * 0.6 - 0.3, 15 + stufe, { boss: true });
    // Regal-Reihen (mit einem Quergang)
    [-T2 * 0.26, -T2 * 0.14, -T2 * 0.02].forEach(function (rz) {
      for (var x = -B * 0.4 + 5; x < B * 0.1; x += 10.4) { if (Math.abs(x + B * 0.16) < 5) continue; V.setz('regal_markt', x, rz, 0, 2.4); }
    });
    // Kühltruhen links an der Wand, Kassen vorne (Durchgang in der Mitte)
    for (var kz = -T2 * 0.1; kz < T2 * 0.16; kz += 5.6) V.setz('kuehltruhe', -B * 0.45, kz, PI / 2, 2);
    [-B * 0.38, -B * 0.27, -B * 0.16, B * 0.16, B * 0.27, B * 0.38].forEach(function (kx) { V.setz('kasse', kx, T2 * 0.215, PI / 2, 1.9); });
    // Obst & Gemüse
    var obst = rechteck(B * 0.2, -T2 * 0.44, B * 0.44, -T2 * 0.01);
    V.streue('obststand', 7 + Math.min(2, stufe), 1.8, 2.1, obst, { ry: 0 });
    V.streue('holzkiste', 6, 1.3, 1.6, obst); V.streue('korb', 5, 1.3, 1.6, obst);
    [['melone', 8], ['honigmelone', 6], ['kuerbis', 5], ['ananas', 10], ['kohl', 12], ['karotte', 40], ['apfel', 40], ['orange', 40], ['zitrone', 30], ['banane', 30], ['birne', 20], ['traube', 20], ['kiwi', 20]].forEach(function (q) { if (L.TYPEN[q[0]]) V.streue(q[0], q[1], 0.95, 1.3, obst); });
    // Bäckerei hinten links
    var back = rechteck(-B * 0.45, -T2 * 0.45, -B * 0.22, -T2 * 0.34);
    V.streue('tisch', 2, 2, 2.2, back); V.streue('kuchen', 4, 1.3, 1.6, back);
    V.streue('brot', 30, 1.3, 1.7, back);
    [['muffin', 20], ['donut', 20], ['keks', 30], ['makrone', 16], ['cupcake', 10]].forEach(function (q) { if (L.TYPEN[q[0]]) V.streue(q[0], q[1], 0.9, 1.2, back); });
    // Getränke-Ecke vorne rechts
    var trink = rechteck(B * 0.22, T2 * 0.07, B * 0.45, T2 * 0.17);
    V.streue('palette', 3, 1.3, 1.5, trink); V.streue('getraenkekiste', 22, 1.5, 1.8, trink); V.streue('flasche', 30, 1.1, 1.4, trink);
    // Waren vor den Regalen (umgefallen, ausgepackt …), Körbe, Angebots-Schilder
    [-T2 * 0.26, -T2 * 0.14, -T2 * 0.02].forEach(function (rz) {
      var gang = rechteck(-B * 0.42, rz + 2.4, B * 0.12, rz + 7);
      [['dose', 18], ['milchtuete', 6], ['muesli', 8], ['joghurt', 8], ['klopapier', 4]].forEach(function (q) { V.streue(q[0], q[1], 2.0, 2.5, gang); });
      V.streue('schokoriegel', 6, 0.8, 1.05, gang); V.streue('bonbon', 8, 0.8, 1.05, gang);
    });
    V.streue('aufsteller', 10, 1.8, 2.1, ueberall(B * 0.85, T2 * 0.55));
    V.streue('einkaufskorb', 14, 1.5, 1.8, ueberall(B * 0.85, T2 * 0.55));
    V.streue('einkaufswagen', 6, 1.5, 1.6, ueberall(B * 0.75, T2 * 0.45));
    for (var wi = 0; wi < 6; wi++) V.setz('einkaufswagen', B * 0.08 + wi * 2.1, vorn + 2, 0, 1.5);     // Wagen-Schlange am Eingang
    // Parkplatz: Autos in den Lücken, Wagen, Laternen, Büsche
    var autos = ['auto', 'kleinwagen', 'auto', 'lieferwagen', 'kleinwagen', 'taxi'];
    for (var ax = -B / 2 + 5.25; ax < B / 2 - 3; ax += 4.5) {
      if (rnd() < 0.55) V.setz(autos[Math.floor(rnd() * autos.length)], ax, reihe1, PI / 2 + (rnd() < 0.5 ? 0 : PI), 0.95);
      if (rnd() < 0.55) V.setz(autos[Math.floor(rnd() * autos.length)], ax, reihe2, PI / 2 + (rnd() < 0.5 ? 0 : PI), 0.95);
    }
    V.streue('einkaufswagen', 5, 1.5, 1.6, rechteck(-B * 0.45, vorn + 5, B * 0.45, T2 / 2 - 2));
    for (var lt = -B / 2 + 12; lt < B / 2 - 6; lt += 24) V.setz('laterne', lt, (reihe1 + reihe2) / 2, 0, 1.6);
    V.streue('busch', 12, 1.8, 2.4, function (r) { return { x: (r() - 0.5) * B * 0.95, z: T2 / 2 - 4 }; });
    V.streue('muelltonne', 3, 1, 1.1, rechteck(-B * 0.4, vorn + 1, B * 0.4, vorn + 3.5));
    V.streue('blumenkuebel', 4, 1.2, 1.4, rechteck(-B * 0.4, vorn + 1, B * 0.4, vorn + 3.5));
    // Kleinkram überall drinnen
    var drin = function (r) { return { x: (r() - 0.5) * B * 0.94, z: -T2 / 2 + 2 + r() * (vorn + T2 / 2 - 4) }; };
    var klein = { dose: 120, milchtuete: 50, joghurt: 80, kaese: 40, brot: 20, eierkarton: 45, muesli: 50, klopapier: 26 };       // neue Waren (klein gebaut)
    Object.keys(klein).forEach(function (t) { if (L.TYPEN[t]) V.streue(t, Math.round(klein[t] * (1 + stufe * 0.15)), 2.0, 2.6, drin); });
    var naschen = { flasche: 40, bonbon: 70, schokoriegel: 30, gummibaer: 60, keks: 30, apfel: 30, banane: 20 };                    // bekannte Sachen in ihrer normalen Größe
    Object.keys(naschen).forEach(function (t) { if (L.TYPEN[t]) V.streue(t, Math.round(naschen[t] * (1 + stufe * 0.15)), 0.8, 1.1, drin); });
    return { groesse: [B, T2], boden: lw.c, objekte: V.liste, umland: 0xbdb8ae };
  } };

/* ---------- 🚂 Bahnhof: vier Gleise mit zwei Bahnsteigen, fahrende Züge, oben das Lok-Gelände mit der Riesen-Dampflok,
   vorn der Bahnhofsplatz mit Bahnhofsgebäude und Bus-Spur ---------- */
THEMEN.bahnhof = { name: 'Estación de tren', symbol: '🚂', r0: 0.5, zeit: 165, boss: 'riesenlok', beta: 0.32,
  bau: function (seed, st, stufe) {
    var rnd = zufall(seed), B = 150 + stufe * 10, T2 = B, V = new Verteiler(B, T2, rnd), gf = grasFarben(st), winter = st && st.gras === 'winter';
    var lw = leinwand(B, T2, 2048), g = lw.g;
    var GL = [-0.28, -0.16, -0.06, 0.06].map(function (f) { return f * T2; });
    var BS = [(GL[0] + GL[1]) / 2, (GL[2] + GL[3]) / 2], halbB = (GL[1] - GL[0]) / 2 - 2.4, rand = B * 0.44;
    var unten = GL[3] + 2.6, busZ = T2 * 0.445;
    // Grund: Wiese ganz oben, Bahngelände (Schotter), vorn Pflaster
    g.fillStyle = gf.grund; g.fillRect(-B / 2, -T2 / 2, B, T2);
    flecken(g, rnd, B, T2, 120, gf.fl, 2, 8, 0.3);
    g.fillStyle = '#a39a8b'; g.fillRect(-B / 2, -T2 * 0.47, B, unten + T2 * 0.47);
    for (var k = 0; k < 3000; k++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(60,50,40,0.12)'; g.fillRect((rnd() - 0.5) * B, -T2 * 0.47 + rnd() * (unten + T2 * 0.47), 0.3 + rnd() * 0.4, 0.3 + rnd() * 0.4); }
    g.fillStyle = '#d6d0c6'; g.fillRect(-B / 2, unten, B, T2 / 2 - unten);
    g.strokeStyle = 'rgba(120,110,95,0.22)'; g.lineWidth = 0.06; g.beginPath();
    for (var pz = unten, zr = 0; pz < T2 / 2; pz += 1.2, zr++) { g.moveTo(-B / 2, pz); g.lineTo(B / 2, pz); for (var px = -B / 2 + (zr % 2 ? 0.6 : 0); px < B / 2; px += 1.2) { g.moveTo(px, pz); g.lineTo(px, pz + 1.2); } }
    g.stroke();
    // rote Klinker-Bänder auf dem Platz + Bus-Spur
    g.fillStyle = '#b5523b'; g.fillRect(-B / 2, unten + 1.2, B, 0.8); g.fillRect(-1.2, unten, 2.4, busZ - unten);
    g.fillStyle = '#6f747c'; g.fillRect(-B / 2, busZ, B, T2 / 2 - busZ);
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 0.2; g.setLineDash([2, 1.5]); g.beginPath(); g.moveTo(-B / 2, T2 * 0.4675); g.lineTo(B / 2, T2 * 0.4675); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#ffd43b'; g.fillRect(-B / 2, busZ, B, 0.25);
    // Gleise: Schotterbett, Holzschwellen, zwei Schienen
    var sperr = [];   // Gleis-Streifen: da stellt das Spiel später nichts hin (z. B. die Mutprobe)
    function gleis(z, x0, x1, k) {
      k = k || 1; sperr.push([x0, x1, z - 2.6 * k, z + 2.6 * k]);
      g.fillStyle = '#8b8378'; g.fillRect(x0, z - 2.6 * k, x1 - x0, 5.2 * k);
      for (var s = 0; s < (x1 - x0) * 4 * k; s++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.13)' : 'rgba(0,0,0,0.14)'; g.fillRect(x0 + rnd() * (x1 - x0), z - 2.6 * k + rnd() * 5.2 * k, 0.25 * k, 0.25 * k); }
      g.fillStyle = '#6d4c41'; for (var x = x0 + 0.3 * k; x < x1 - 0.2 * k; x += 0.75 * k) g.fillRect(x, z - 1.6 * k, 0.3 * k, 3.2 * k);
      [-1.05, 1.05].forEach(function (o) { g.fillStyle = '#4e545c'; g.fillRect(x0, z + o * k - 0.13 * k, x1 - x0, 0.26 * k); g.fillStyle = '#dde1e6'; g.fillRect(x0, z + o * k - 0.06 * k, x1 - x0, 0.11 * k); });
    }
    GL.forEach(function (z) { gleis(z, -B / 2, B / 2); });
    var abst = T2 * 0.37, depL = [-B * 0.47, -B * 0.17], depR = [B * 0.17, B * 0.47];
    var bossS = 2.7 + stufe * 0.15, bossK = 1.3 * bossS / 1.05, bossZ = -T2 * 0.4;   // Riesen-Gleis: so breit, dass die Riesen-Räder auf den Schienen stehen
    gleis(-abst, depL[0], depL[1]); gleis(-abst, depR[0], depR[1]); gleis(bossZ, -B * 0.13, B * 0.13, bossK);
    // Bahnsteige mit weißer Kante, gelber Sicherheitslinie und Gleisnummern
    BS.forEach(function (bz, i) {
      g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(-rand + 0.4, bz - halbB + 0.4, rand * 2, halbB * 2);
      g.fillStyle = '#cfcac2'; g.fillRect(-rand, bz - halbB, rand * 2, halbB * 2);
      g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = 0.06; g.beginPath();
      for (var x = -rand; x <= rand; x += 2) { g.moveTo(x, bz - halbB); g.lineTo(x, bz + halbB); }
      g.moveTo(-rand, bz); g.lineTo(rand, bz); g.stroke();
      g.fillStyle = '#ffffff'; g.fillRect(-rand, bz - halbB, rand * 2, 0.3); g.fillRect(-rand, bz + halbB - 0.3, rand * 2, 0.3);
      g.fillStyle = '#ffd43b'; g.fillRect(-rand, bz - halbB + 1.0, rand * 2, 0.3); g.fillRect(-rand, bz + halbB - 1.3, rand * 2, 0.3);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 2.2px sans-serif';
      [-0.3, 0.3].forEach(function (fx) {
        [[bz - halbB + 2.6, i * 2 + 1], [bz + halbB - 2.6, i * 2 + 2]].forEach(function (q) {
          g.fillStyle = '#1e40af'; g.fillRect(fx * B - 1.4, q[0] - 1.4, 2.8, 2.8); g.fillStyle = '#ffffff'; g.fillText(String(q[1]), fx * B, q[0] + 0.1);
        });
      });
    });
    if (winter) { g.fillStyle = 'rgba(244,248,252,0.42)'; g.fillRect(-B / 2, -T2 / 2, B, T2); }
    // 👑 Riesen-Dampflok auf dem Lok-Gelände ganz hinten
    V.setz('riesenlok', 0, bossZ, 0, bossS, { boss: true });
    // Züge auf den Hauptgleisen (fahren hin und her), Prellböcke an den Enden
    V.setz('dampflok', B * 0.15, GL[0], PI, 1);
    V.setz('triebwagen', -B * 0.2, GL[1], 0, 1);
    V.setz('triebwagen', B * 0.22, GL[2], PI, 1);
    V.setz('dampflok', -B * 0.25, GL[3], 0, 1);
    GL.forEach(function (z) { V.setz('prellbock', -B / 2 + 1.0, z, 0, 1); V.setz('prellbock', B / 2 - 1.0, z, PI, 1); });
    // Güterwagen auf den Abstellgleisen
    var wagen = ['gueterwagen', 'kesselwagen', 'holzwagen'];
    [depL, depR].forEach(function (d) {
      for (var x = d[0] + 5.3; x <= d[1] - 5.3; x += 7.4) if (rnd() < 0.8) V.setz(wagen[Math.floor(rnd() * 3)], x, -abst, rnd() < 0.5 ? 0 : PI, 1);
      V.setz('prellbock', d[0] + 0.9, -abst, 0, 1); V.setz('prellbock', d[1] - 0.9, -abst, PI, 1);
    });
    // Lok-Gelände: Wasserturm, Stellwerke, Kisten
    V.setz('wasserturm', -B * 0.3, -T2 * 0.445, rnd() * PI, 1);
    V.setz('stellwerk', B * 0.3, -T2 * 0.445, 0, 1);
    V.setz('stellwerk', -B * 0.36, (GL[1] + GL[2]) / 2, 0, 0.95);
    V.streue('holzkiste', 8, 1.4, 1.9, rechteck(-B * 0.47, -T2 * 0.48, -B * 0.38, -T2 * 0.41));
    V.streue('palette', 4, 1.6, 1.9, rechteck(B * 0.38, -T2 * 0.48, B * 0.47, -T2 * 0.41));
    V.streue('fass', 8, 1.2, 1.5, rechteck(-B * 0.26, -T2 * 0.48, -B * 0.17, -T2 * 0.42));
    // Signale neben den Gleisen
    [-0.43, 0.43].forEach(function (fx) {
      V.setz('signal', fx * B, GL[0] - 3.2, 0, 1); V.setz('signal', fx * B, GL[1] + 3.2, PI, 1);
      V.setz('signal', fx * B, GL[2] - 3.2, 0, 1); V.setz('signal', fx * B, GL[3] + 3.2, PI, 1);
    });
    // Bahnsteige: Wartehäuschen, Uhren, Automaten, Bänke, Laternen, Gepäckwagen
    BS.forEach(function (bz) {
      [-0.15, 0.15].forEach(function (fx) { V.setz('haltestelle', fx * B, bz, 0, 1); });
      [-0.33, 0.0, 0.33].forEach(function (fx) { V.setz('bahnhofsuhr', fx * B, bz, 0, 1.2); });
      for (var lx = -rand + 6; lx < rand - 4; lx += 13) if (V.frei(lx + 6.5, bz, 0.6)) V.setz('laterne', lx + 6.5, bz, 0, 1.3);   // nie in ein Wartehäuschen
      var bahnsteig = rechteck(-rand + 2, bz - halbB + 1.6, rand - 2, bz + halbB - 1.6);
      V.streue('bank', 8, 1, 1.1, bahnsteig, { ry: 0 });
      V.streue('fahrkartenautomat', 3, 1, 1.1, bahnsteig, { ry: 0 });
      V.streue('muelltonne', 5, 1, 1.1, bahnsteig);
      V.streue('gepaeckwagen', 3, 1.1, 1.3, bahnsteig, { ry: 0 });
      V.streue('koffer', 26, 1.2, 1.6, bahnsteig);
    });
    // Bahnhofsplatz: Gebäude, Brunnen, Kiosk, Fahrräder, Bäume, Haltestellen und Busse
    V.setz('bahnhofsgebaeude', 0, T2 * 0.37, 0, 0.85);
    V.setz('brunnen', -B * 0.25, T2 * 0.22, 0, 1);
    V.setz('kiosk', B * 0.3, T2 * 0.2, rnd() * PI, 1);
    for (var fi = 0; fi < 10; fi++) V.setz('fahrrad', B * 0.12 + fi * 1.1, T2 * 0.3, PI / 2, 0.45);
    V.setz('haltestelle', -B * 0.25, busZ - 1.6, PI, 1); V.setz('haltestelle', B * 0.28, busZ - 1.6, PI, 1);
    V.setz('bus', -B * 0.12, T2 * 0.455, 0, 0.9); V.setz('bus', B * 0.2, T2 * 0.48, PI, 0.9);
    V.streue('baum', 8 + stufe, 1.7, 2.1, function (r) { return { x: (r() - 0.5) * B * 0.9, z: T2 * 0.42 }; });
    V.streue('baum', 6, 1.7, 2.1, function (r) { return { x: (r() < 0.5 ? -1 : 1) * B * (0.38 + r() * 0.08), z: T2 * (0.15 + r() * 0.22) }; });
    V.streue('laterne', 8, 1.3, 1.4, rechteck(-B * 0.45, unten + 3, B * 0.45, T2 * 0.4));
    V.streue('bank', 8, 1, 1.1, rechteck(-B * 0.45, unten + 3, B * 0.45, T2 * 0.4));
    V.streue('blumenkuebel', 10, 1.1, 1.4, rechteck(-B * 0.45, unten + 3, B * 0.45, T2 * 0.4));
    V.streue('muelltonne', 5, 1, 1.1, rechteck(-B * 0.45, unten + 3, B * 0.45, T2 * 0.4));
    V.streue('fahrkartenautomat', 2, 1, 1.1, rechteck(-B * 0.1, T2 * 0.31, B * 0.1, T2 * 0.32), { ry: PI });
    // Parkplätze links am Platz (Autos stehen quer), Roller, Blumen
    var autos = ['auto', 'kleinwagen', 'taxi', 'auto', 'kleinwagen'];
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 0.18; g.beginPath();
    for (var ax = -B * 0.44; ax < -B * 0.12; ax += 3.2) { g.moveTo(ax, T2 * 0.3); g.lineTo(ax, T2 * 0.335); if (rnd() < 0.75) V.setz(autos[Math.floor(rnd() * autos.length)], ax + 1.6, T2 * 0.3175, rnd() < 0.5 ? PI / 2 : -PI / 2, 0.9); }
    g.stroke();
    V.streue('roller', 6, 1, 1.1, rechteck(B * 0.1, T2 * 0.26, B * 0.3, T2 * 0.29));
    V.streue('blume', 90, 0.9, 1.3, rechteck(-B * 0.46, T2 * 0.38, B * 0.46, T2 * 0.43));
    var mitte = rechteck(-B * 0.46, GL[1] + 3.2, B * 0.46, GL[2] - 3.2);
    V.streue('holzkiste', 10, 1.2, 1.7, mitte); V.streue('fass', 8, 1.1, 1.4, mitte); V.streue('palette', 4, 1.4, 1.7, mitte);
    V.streue('busch', 18, 1.8, 2.6, function (r) { return { x: (r() - 0.5) * B * 0.94, z: -T2 / 2 + 3.5 }; });
    // Kleinkram – nie auf den Schienen
    var zonen = [
      [-rand + 1, rand - 1, BS[0] - halbB + 1.4, BS[0] + halbB - 1.4, 3],
      [-rand + 1, rand - 1, BS[1] - halbB + 1.4, BS[1] + halbB - 1.4, 3],
      [-B * 0.46, B * 0.46, GL[1] + 3, GL[2] - 3, 1.5],
      [-B * 0.46, B * 0.46, Math.max(-abst + 3, bossZ + 2.6 * bossK + 0.5), GL[0] - 3, 1],     // zwischen Lok-Gelände und Gleis 1
      [-B * 0.46, -B * 0.15, -T2 * 0.47, -abst - 3, 0.5], [B * 0.15, B * 0.46, -T2 * 0.47, -abst - 3, 0.5],   // hinter den Abstellgleisen
      [-B * 0.46, B * 0.46, unten + 1, busZ - 1, 4]
    ];
    var summe = zonen.reduce(function (a, q) { return a + q[4]; }, 0);
    function irgendwo(r) { var w = r() * summe, q = zonen[0]; for (var i = 0; i < zonen.length; i++) { w -= zonen[i][4]; if (w <= 0) { q = zonen[i]; break; } } return { x: q[0] + r() * (q[1] - q[0]), z: q[2] + r() * (q[3] - q[2]) }; }
    var klein = { koffer: [60, 1.2, 1.6], brezel: [120, 0.95, 1.25], zeitung: [90, 1.4, 1.8], becher: [50, 0.9, 1.2], flasche: [40, 0.8, 1.1], apfel: [40, 0.8, 1.1], banane: [30, 0.8, 1.1], keks: [50, 0.8, 1.1], bonbon: [80, 0.8, 1.1], eistuete: [30, 0.9, 1.2], donut: [30, 0.8, 1.1], muffin: [25, 0.8, 1.1] };
    Object.keys(klein).forEach(function (t) { var q = klein[t]; if (L.TYPEN[t]) V.streue(t, Math.round(q[0] * (1 + stufe * 0.15)), q[1], q[2], irgendwo); });
    var lb = laubFarbe(st, rnd); if (lb != null) V.liste.forEach(function (o) { if (o.typ === 'baum' || o.typ === 'busch') o.farbe = laubFarbe(st, rnd); });
    return { groesse: [B, T2], boden: lw.c, objekte: V.liste, umland: gf.umland, sperr: sperr };
  } };

/* ---------- 🎡 Rummelplatz: Riesenrad, Autoscooter (kurven im Kreis), Kettenkarussell (dreht sich), Buden-Ring, Schaustellerwagen ---------- */
THEMEN.rummel = { name: 'Feria', symbol: '🎡', r0: 0.5, zeit: 160, boss: 'riesenrad', beta: 0.33, stimmungen: ['sommer', 'nacht'],
  bau: function (seed, st, stufe) {
    var rnd = zufall(seed), B = 150 + stufe * 10, T2 = B, V = new Verteiler(B, T2, rnd), gf = grasFarben(st), nacht = st && st.nacht;
    var lw = leinwand(B, T2, 2048), g = lw.g;
    function rr(x, z, w, d, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, z, w, d, r); else g.rect(x, z, w, d); }
    // Wiese ringsum, innen der Festplatz aus hellem Kies mit Konfetti
    g.fillStyle = gf.grund; g.fillRect(-B / 2, -T2 / 2, B, T2);
    flecken(g, rnd, B, T2, 120, gf.fl, 2, 8, 0.3);
    var px0 = -B * 0.44, px1 = B * 0.44, pz0 = -T2 * 0.47, pz1 = T2 * 0.45;
    g.fillStyle = 'rgba(0,0,0,0.12)'; rr(px0 + 0.6, pz0 + 0.6, px1 - px0, pz1 - pz0, 7); g.fill();
    g.fillStyle = '#d8c7a0'; rr(px0, pz0, px1 - px0, pz1 - pz0, 7); g.fill();
    for (var k = 0; k < 4000; k++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(110,90,60,0.14)'; g.fillRect(px0 + rnd() * (px1 - px0), pz0 + rnd() * (pz1 - pz0), 0.25 + rnd() * 0.3, 0.25 + rnd() * 0.3); }
    // Rundweg (Ellipse) + Weg vom Eingang hinauf zum Riesenrad
    var ex = B * 0.33, ez = T2 * 0.29, mz = T2 * 0.03, bossZ = -T2 * 0.33;
    [[9, '#ad976d'], [8, '#c6b28a']].forEach(function (s) {
      g.lineWidth = s[0]; g.strokeStyle = s[1]; g.lineCap = 'round';
      g.beginPath(); g.ellipse(0, mz, ex, ez, 0, 0, PI * 2); g.stroke();
      g.beginPath(); g.moveTo(0, pz1); g.lineTo(0, mz + ez); g.moveTo(0, mz - ez); g.lineTo(0, bossZ + 6); g.stroke();
    });
    var KONF = ['#ff5d8f', '#ffd23f', '#3ec6ff', '#7ee08a', '#b388ff', '#ff9f43'];
    for (var c = 0; c < 1600; c++) { g.fillStyle = KONF[c % 6]; g.save(); g.translate(px0 + rnd() * (px1 - px0), pz0 + rnd() * (pz1 - pz0)); g.rotate(rnd() * PI); g.fillRect(-0.2, -0.08, 0.4, 0.16); g.restore(); }
    // Autoscooter-Feld links im Ring: dunkle Platten, gelb-schwarzer Rand, Bande drumherum
    var ax0 = -B * 0.25, ax1 = -B * 0.08, az0 = mz - 9, az1 = mz + 9, imFeld = function (x, z, m) { return x > ax0 - m && x < ax1 + m && z > az0 - m && z < az1 + m; };
    g.fillStyle = '#ffc107'; g.fillRect(ax0 - 0.8, az0 - 0.8, ax1 - ax0 + 1.6, az1 - az0 + 1.6);
    g.fillStyle = '#3b3f46'; g.fillRect(ax0, az0, ax1 - ax0, az1 - az0);
    g.strokeStyle = 'rgba(255,255,255,0.09)'; g.lineWidth = 0.08; g.beginPath();
    for (var gx = ax0; gx <= ax1; gx += 2) { g.moveTo(gx, az0); g.lineTo(gx, az1); } for (var gz = az0; gz <= az1; gz += 2) { g.moveTo(ax0, gz); g.lineTo(ax1, gz); } g.stroke();
    // Bande gleichmäßig verteilt (keine Lücken an den Ecken) – nur vorn in der Mitte ein Durchgang
    var nbx = Math.ceil((ax1 - ax0) / 3.9), nbz = Math.ceil((az1 - az0) / 3.9), sbx = (ax1 - ax0) / nbx, sbz = (az1 - az0) / nbz;
    for (var bi = 0; bi < nbx; bi++) { var bx = ax0 + sbx * (bi + 0.5); V.setz('bande', bx, az0 - 0.3, 0, sbx / 3.9); if (bi !== Math.floor(nbx / 2)) V.setz('bande', bx, az1 + 0.3, 0, sbx / 3.9); }
    for (var bj = 0; bj < nbz; bj++) { var bz = az0 + sbz * (bj + 0.5); V.setz('bande', ax0 - 0.3, bz, PI / 2, sbz / 3.9); V.setz('bande', ax1 + 0.3, bz, PI / 2, sbz / 3.9); }
    [[ax0 - 1.6, az0 - 1.6], [ax1 + 1.6, az0 - 1.6], [ax0 - 1.6, az1 + 1.6], [ax1 + 1.6, az1 + 1.6]].forEach(function (p) { V.setz('laterne', p[0], p[1], 0, 1.4); });
    V.streue('autoscooter', 7, 1.1, 1.2, rechteck(ax0 + 2.4, az0 + 2.2, ax1 - 2.4, az1 - 2.2));   // fahren im Spiel auf einer Oval-Bahn (scooterBahn)
    // 👑 Riesenrad oben am Ende des Weges, Kettenkarussell rechts im Ring, Karussell in der Mitte
    V.setz('riesenrad', 0, bossZ, 0, 2.0 + stufe * 0.12, { boss: true });
    V.setz('kettenkarussell', B * 0.17, mz - 2, rnd() * PI, 1.4);
    var kz = mz - T2 * 0.13, rb = 8;
    V.setz('karussell', 0, kz, rnd() * PI, 1.2);
    // 🚂 Bimmelbahn: runde Schiene ums Karussell, Lok + 3 Wagen (fahren im Spiel im Kreis – bimmelBahn)
    g.lineWidth = 1.9; g.strokeStyle = '#a1887f'; g.beginPath(); g.arc(0, kz, rb, 0, PI * 2); g.stroke();
    g.lineWidth = 0.16; g.strokeStyle = '#6d4c41';
    for (var sw = 0; sw < 64; sw++) { var swa = sw / 64 * PI * 2; g.beginPath(); g.moveTo(Math.cos(swa) * (rb - 0.85), kz + Math.sin(swa) * (rb - 0.85)); g.lineTo(Math.cos(swa) * (rb + 0.85), kz + Math.sin(swa) * (rb + 0.85)); g.stroke(); }
    [rb - 0.5, rb + 0.5].forEach(function (rs) { g.lineWidth = 0.14; g.strokeStyle = '#78909c'; g.beginPath(); g.arc(0, kz, rs, 0, PI * 2); g.stroke(); });
    var zugA = rnd() * PI * 2;
    ['bimmellok', 'bimmelwagen', 'bimmelwagen', 'bimmelwagen'].forEach(function (t, n) {
      var a = zugA - (n ? 0.29 + (n - 1) * 0.26 : 0);
      V.setz(t, Math.cos(a) * rb, kz + Math.sin(a) * rb, Math.atan2(-Math.cos(a), -Math.sin(a)), 1);
    });
    V.setz('gluecksradstand', -B * 0.11, T2 * 0.21, 0, 1.15); V.setz('popcornwagen', B * 0.11, T2 * 0.21, rnd() * PI, 1.2);
    // Buden-Ring: außen am Weg (schauen nach innen), innen ein paar (schauen nach außen)
    var BUDEN = ['rummelbude', 'losbude', 'dosenwerfen', 'zuckerbude', 'gluecksradstand', 'losbude', 'popcornwagen', 'dosenwerfen', 'zuckerbude', 'rummelbude'];
    function ring(n, plus, innen) {
      for (var i = 0; i < n; i++) {
        var a = i / n * PI * 2 + (innen ? 0.12 : 0), ca = Math.cos(a), sa = Math.sin(a);
        if (Math.abs(a - PI / 2) < 0.22 || Math.abs(a - PI * 1.5) < 0.22) continue;           // Eingang unten + Weg zum Riesenrad frei lassen
        var x = ca * (ex + plus), z = mz + sa * (ez + plus);
        if (imFeld(x, z, 3) || !V.frei(x, z, 2.2)) continue;
        var ry = innen ? Math.atan2(ca, sa) : Math.atan2(-ca, -sa);
        V.setz(BUDEN[Math.floor(rnd() * BUDEN.length)], x, z, ry, 1.1 + rnd() * 0.1);
        if (nacht) { var lg = g.createRadialGradient(x, z, 0, x, z, 6); lg.addColorStop(0, 'rgba(255,214,120,0.5)'); lg.addColorStop(1, 'rgba(255,214,120,0)'); g.fillStyle = lg; g.beginPath(); g.arc(x, z, 6, 0, PI * 2); g.fill(); }
      }
    }
    ring(24, 6.4, false); ring(14, -6.4, true);
    // Schaustellerwagen hinten + an der rechten Seite
    for (var wx = -B * 0.41; wx < B * 0.42; wx += 7.6) if (rnd() < 0.85) V.setz('wohnwagen', wx, -T2 * 0.44, rnd() < 0.5 ? 0 : PI, 1.05);
    for (var wz = T2 * 0.12; wz < T2 * 0.4; wz += 7.6) if (V.frei(B * 0.41, wz, 3)) V.setz('wohnwagen', B * 0.41, wz, rnd() < 0.5 ? PI / 2 : -PI / 2, 1.05);
    // Eingang: zwei Kassen-Kioske, Luftballon-Trauben, Laternen, Bänke, Mülleimer
    V.setz('kiosk', -9, T2 * 0.415, 0, 1); V.setz('kiosk', 9, T2 * 0.415, 0, 1);
    V.setz('rummeltor', 0, pz1 - 0.8, 0, 1);
    // Willkommens-Schrift auf dem Weg (bunte Buchstaben mit dunklem Rand)
    g.save(); g.font = 'bold 2.6px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    var WORT = 'FERIA', wb = g.measureText(WORT).width, wx = -wb / 2;
    for (var wi = 0; wi < WORT.length; wi++) {
      var ch = WORT[wi], cw = g.measureText(ch).width, cx = wx + cw / 2; wx += cw;
      g.lineWidth = 0.5; g.strokeStyle = 'rgba(60,30,80,0.75)'; g.strokeText(ch, cx, pz1 - 11);
      g.fillStyle = KONF[wi % 6]; g.fillText(ch, cx, pz1 - 11);
    }
    g.restore();
    // 🌙 Nachts: bunte Lichtflecken unter den Fahrgeschäften
    if (nacht) [[0, bossZ, 16, '255,90,140'], [0, kz, 13, '90,170,255'], [B * 0.17, mz - 2, 10, '190,110,255'], [(ax0 + ax1) / 2, mz, 15, '80,230,220'], [0, pz1 - 2, 9, '255,210,90']].forEach(function (lf) {
      var lg2 = g.createRadialGradient(lf[0], lf[1], 0, lf[0], lf[1], lf[2]); lg2.addColorStop(0, 'rgba(' + lf[3] + ',0.58)'); lg2.addColorStop(0.55, 'rgba(' + lf[3] + ',0.3)'); lg2.addColorStop(1, 'rgba(' + lf[3] + ',0)');
      g.fillStyle = lg2; g.beginPath(); g.arc(lf[0], lf[1], lf[2], 0, PI * 2); g.fill();
    });
    [[-B * 0.3, T2 * 0.37], [B * 0.28, T2 * 0.37], [-B * 0.38, -T2 * 0.3], [B * 0.36, -T2 * 0.32], [-B * 0.04, -T2 * 0.2]].forEach(function (p) { V.streue('luftballon', 9, 0.95, 1.2, kreis(p[0], p[1], 2.4)); });
    for (var li = 0; li < 26; li++) { var la = li / 26 * PI * 2 + 0.05, lx = Math.cos(la) * (ex + 3.4 * (li % 2 ? 1 : -1)), lz = mz + Math.sin(la) * (ez + 3.4 * (li % 2 ? 1 : -1)); if (!imFeld(lx, lz, 1.5) && V.frei(lx, lz, 0.6)) V.setz('laterne', lx, lz, 0, 1.3); }
    var platz = function (r2) { for (var v = 0; v < 8; v++) { var x = (r2() - 0.5) * (px1 - px0 - 4), z = pz0 + 2 + r2() * (pz1 - pz0 - 4); if (!imFeld(x, z, 1) && Math.abs(Math.hypot(x, z - kz) - rb) > 1.6) return { x: x, z: z }; } return { x: 0, z: T2 * 0.3 }; };
    V.streue('bank', 12, 1, 1.1, platz); V.streue('muelltonne', 10, 1, 1.1, platz); V.streue('blumenkuebel', 8, 1.1, 1.3, platz);
    // Bäume + Büsche auf der Wiese ringsum
    V.streue('baum', 10 + stufe, 1.6, 2.0, function (r2) { var e = r2() < 0.5 ? -1 : 1; return { x: e * (B / 2 - 4.5), z: (r2() - 0.5) * T2 * 0.9 }; });
    V.streue('baum', 6, 1.6, 2.0, function (r2) { return { x: (r2() - 0.5) * B * 0.9, z: T2 / 2 - 4 }; });
    V.streue('busch', 18, 1.6, 2.4, function (r2) { var s2 = Math.floor(r2() * 3); return s2 === 0 ? { x: (r2() - 0.5) * B * 0.95, z: T2 * 0.475 } : { x: (s2 === 1 ? -1 : 1) * B * 0.47, z: (r2() - 0.5) * T2 * 0.95 }; });
    // Naschzeug + Kleinkram (nie im Autoscooter-Feld)
    // (die Süßigkeiten aus dem Süßigkeitenland sind dort riesig gebaut – hier in Rummel-Größe)
    var klein = { popcorn: [110, 1.0, 1.35], liebesapfel: [90, 0.9, 1.2], zuckerwatte: [60, 0.2, 0.28], lebkuchenherz: [60, 1.0, 1.4], luftballon: [40, 0.9, 1.15], windraedchen: [50, 0.9, 1.2],
      troete: [50, 1.0, 1.4], eistuete: [40, 0.4, 0.55], becher: [40, 0.8, 1.0], bonbon: [90, 0.5, 0.7], lolli: [50, 0.5, 0.7], keks: [40, 0.6, 0.8], donut: [30, 0.5, 0.7], ball: [14, 0.5, 0.8], pupskissen: [12, 1.0, 1.3], blume: [60, 0.9, 1.3] };
    Object.keys(klein).forEach(function (t) { var q = klein[t]; if (L.TYPEN[t]) V.streue(t, Math.round(q[0] * (1 + stufe * 0.15)), q[1], q[2], platz); });
    var lb = laubFarbe(st, rnd); if (lb != null) V.liste.forEach(function (o) { if (o.typ === 'baum' || o.typ === 'busch') o.farbe = laubFarbe(st, rnd); });
    return { groesse: [B, T2], boden: lw.c, objekte: V.liste, umland: gf.umland, sperr: [[ax0 - 1, ax1 + 1, az0 - 1, az1 + 1], [-rb - 1.5, rb + 1.5, kz - rb - 1.5, kz + rb + 1.5]],
      scooterBahn: { x: (ax0 + ax1) / 2, z: mz, rx: (ax1 - ax0) / 2 - 3, rz: (az1 - az0) / 2 - 2.2 },
      bimmelBahn: { x: 0, z: kz, r: rb } };
  } };

/* ---------- 🎪 Riesen-Parade (Bonus-Level, abwechselnd mit der Schatzkammer):
   alle Riesen-Dinge stehen an einer Spiral-Straße – vom kleinsten zum größten, dazwischen jede Menge Happen ---------- */
L.PARADE_RIESEN = ['riesenmelone', 'leuchtturm', 'spielburg', 'riesenturm', 'rathaus', 'riesenwagen', 'riesentorte', 'riesenbagger', 'riesenlok', 'riesenrad', 'riesenkuerbis', 'riesenbaum', 'riesenrakete', 'fernsehturm'];
THEMEN.parade = { name: 'Desfile de gigantes', symbol: '🎪', r0: 0.55, zeit: 120, boss: 'fernsehturm', beta: 0.33, stimmungen: ['sommer', 'herbst'], bonus: true,
  bau: function (seed, st, stufe) {
    var rnd = zufall(seed), B = 150 + stufe * 10, T2 = B, V = new Verteiler(B, T2, rnd), gf = grasFarben(st);
    var lw = leinwand(B, T2, 2048), g = lw.g;
    g.fillStyle = gf.grund; g.fillRect(-B / 2, -T2 / 2, B, T2);
    flecken(g, rnd, B, T2, 240, gf.fl, 2, 9, 0.35);
    // Konfetti auf der Wiese
    for (var i = 0; i < 900; i++) { g.fillStyle = ['#ff5d8f', '#ffd23f', '#3ec6ff', '#7ee08a', '#b388ff', '#ff9f43'][i % 6]; g.save(); g.translate((rnd() - 0.5) * B, (rnd() - 0.5) * T2); g.rotate(rnd() * PI); g.fillRect(-0.22, -0.09, 0.44, 0.18); g.restore(); }
    // Spiral-Straße: hier stehen die Riesen
    // beginnt gleich unterhalb vom Startplatz (0, Tiefe·0,14) und dreht sich dann nach außen
    var n = L.PARADE_RIESEN.length, punkte = [], rStart = 0.55 * 1.05, rEnde = 7.2, a0 = PI / 2, schritt = 0.74;
    function spirale(t) { var a = a0 + t * schritt, rr = 12 + t * (B * 0.4 - 12) / (n - 1); return { x: Math.cos(a) * rr, z: Math.sin(a) * rr * 0.92 - 4 }; }
    for (var k = 0; k < n; k++) punkte.push(spirale(k));
    g.lineCap = 'round'; g.lineJoin = 'round';
    [[7.6, '#b3471d'], [6.6, '#f2c14e'], [0.35, '#ffffff']].forEach(function (s, si) {
      g.lineWidth = s[0]; g.strokeStyle = s[1]; if (si === 2) g.setLineDash([1.6, 1.6]);
      g.beginPath(); g.moveTo(0, T2 * 0.14);
      for (var p = 0; p < 60 * (n - 1) + 1; p++) { var sp = spirale(p / 60); g.lineTo(sp.x, sp.z); }
      g.stroke(); g.setLineDash([]);
    });
    // Riesen: je weiter außen, desto größer – jeder passt etwas später ins Loch
    L.PARADE_RIESEN.forEach(function (typ, k) {
      var t = L.TYPEN[typ]; if (!t) return;
      var bb = L.geometrie(t).boundingBox, gx = bb.max.x - bb.min.x, gz = bb.max.z - bb.min.z;
      var mb = (t.ganz ? Math.max(gx, gz) : Math.max(Math.min(gx, gz), Math.max(gx, gz) * (t.passt || 0))) || 1;   // wie der Motor „passt“ rechnet
      var rPasst = rStart * Math.pow(rEnde / rStart, (k + 1) / n), s = 2 * rPasst * 0.86 / mb;
      // runder Festplatz unter jedem Riesen
      var pl = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * s * 0.62 + 1.2, p = punkte[k];
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(p.x, p.z, pl, 0, PI * 2); g.fill();
      g.strokeStyle = ['#ff5d8f', '#ffd23f', '#3ec6ff', '#7ee08a', '#b388ff'][k % 5]; g.lineWidth = 0.5; g.stroke();
      V.setz(typ, p.x, p.z, rnd() * 0.5 - 0.25, s, k === n - 1 ? { boss: true } : { bleibt: true });
    });
    // Happen in allen Größen – damit man von Riese zu Riese wachsen kann
    V.streue('gartenhaus', 2 + stufe, 0.9, 1.1, ueberall(B * 0.85, T2 * 0.85));
    V.streue('eiswagen', 3, 0.9, 1.05, ueberall(B * 0.85, T2 * 0.85));
    V.streue('karussell', 4, 1.0, 1.3, ueberall(B * 0.85, T2 * 0.85));
    V.streue('lebkuchenhaus', 4, 0.9, 1.1, ueberall(B * 0.85, T2 * 0.85));
    V.streue('baum', 10, 3.6, 4.6, ueberall(B, T2));
    V.streue('lollibaum', 12, 0.9, 1.3, ueberall(B, T2));
    V.streue('zuckerwatte', 14, 1, 1.5, ueberall(B, T2));
    V.streue('busch', 16, 2.2, 3.2, ueberall(B, T2));
    V.streue('schirm', 8, 1.1, 1.4, ueberall(B, T2));
    V.streue('picknicktisch', 6, 1.2, 1.4, ueberall(B, T2));
    V.streue('cupcake', 30, 1.5, 3, ueberall(B, T2));
    V.streue('donut', 30, 1.5, 3.2, ueberall(B, T2));
    V.streue('eistuete', 26, 1.2, 2.4, ueberall(B, T2));
    V.streue('ball', 14, 1.0, 2.2, ueberall(B, T2));
    V.streue('melone', 14, 0.9, 1.4, ueberall(B, T2));
    var klein = { apfel: 110, orange: 70, banane: 40, erdbeere: 140, kirsche: 130, beere: 180, bonbon: 160, keks: 90, lolli: 80, muffin: 40, marshmallow: 90, blume: 120 };
    Object.keys(klein).forEach(function (t) { if (L.TYPEN[t]) V.streue(t, Math.round(klein[t] * (1 + stufe * 0.15)), 0.85, 1.25, ueberall(B, T2)); });
    var lb = laubFarbe(st, rnd); if (lb != null) V.liste.forEach(function (o) { if (o.typ === 'baum' || o.typ === 'busch') o.farbe = laubFarbe(st, rnd); });
    return { groesse: [B, T2], boden: lw.c, objekte: V.liste, umland: gf.umland, wetter: 'streusel' };
  } };

L.THEMEN_REIHE = ['obst', 'strand', 'zimmer', 'dorf', 'suess', 'rummel', 'spielplatz', 'baustelle', 'supermarkt', 'hof', 'bahnhof', 'weihnacht', 'weltraum', 'stadt'];
/* Werkzeuge für Welten aus anderen Teilen (z. B. 🎉 Große Sause in loch-sause.js) */
L.weltWerkzeug = { Verteiler: Verteiler, leinwand: leinwand, flecken: flecken, karo: karo, stadtBoden: stadtBoden, strassenDinge: strassenDinge,
  grasFarben: grasFarben, laubFarbe: laubFarbe, ueberall: ueberall, kreis: kreis, rechteck: rechteck, schnee: schnee };

/* Manche Welten haben eigene Stimmungen (Weltall, Zimmer, immer Schnee) – passt die gewünschte nicht, nimm eine passende */
L.stimmungFuer = function (themaKey, wunsch) {
  var th = THEMEN[themaKey], sk = wunsch || 'sommer';
  if (th && th.stimmungen && th.stimmungen.indexOf(sk) < 0) sk = sk === 'nacht' && th.stimmungen.indexOf('nacht') >= 0 ? 'nacht' : th.stimmungen[0];
  return sk;
};
/* Eine Welt bauen: thema + seed + stimmung + stufe */
L.baueWelt = function (themaKey, seed, stimmungKey, stufe) {
  var th = THEMEN[themaKey];
  stimmungKey = L.stimmungFuer(themaKey, stimmungKey);
  var st = L.STIMMUNGEN[stimmungKey];
  var w = th.bau(seed, st, stufe || 0);
  w.thema = themaKey; w.stimmung = stimmungKey;
  w.himmel = st.himmel; w.nacht = st.nacht;
  if (themaKey === 'strand' && st.nacht) w.umland = 0x163a5a;
  if (w.wetter === undefined) w.wetter = wetterFuer(themaKey, stimmungKey, seed);
  bossAmGroessten(w);
  startFrei(w);
  // 🏞️ rundherum Landschaft statt leerem Rand (loch-weite.js); eigene Kulissen (z. B. Rutsch-Berg) gehen vor
  if (!w.kulisse && w.kulisse !== false) w.kulisse = function (T3, mo) { return L.kulisseAllg ? L.kulisseAllg(T3, mo) : null; };
  return w;
};
/* Was in der Luft liegt: Schnee, Herbstlaub, Glühwürmchen, Seifenblasen, Streusel, Pusteblumen-Samen, Sternenfunkeln */
function wetterFuer(th, sk, seed) {
  if (th === 'weltraum') return 'funkeln';
  if (th === 'rummel') return sk === 'nacht' ? 'funkeln' : 'streusel';   // Rummel: tagsüber Konfetti, nachts Funkeln
  if (th === 'weihnacht' || sk === 'winter') return 'schnee';
  if (sk === 'herbst') return 'blaetter';
  if (sk === 'nacht') return th === 'zimmer' || th === 'supermarkt' ? 'funkeln' : th === 'stadt' ? null : 'gluehwuermchen';
  if (th === 'suess') return 'streusel';
  if (th === 'zimmer' || th === 'strand' || th === 'spielplatz') return 'blasen';
  if (th === 'obst' || th === 'hof' || th === 'dorf') return (seed % 3) ? 'pusteblume' : null;
  return null;
}
/* Rund um den Startplatz keine großen Brocken – das Loch soll man von Anfang an gut sehen (nur kleines Futter bleibt) */
function startFrei(w) {
  var sx = w.start ? w.start.x : 0, sz = w.start ? w.start.z : w.groesse[1] * 0.14;   // der Start sucht im Umkreis von 8 um (0, Tiefe·0,14) – oder die Welt sagt selbst, wo
  if (w.startFrei === false) return;
  w.objekte = w.objekte.filter(function (o) {
    if (o.boss || o.bleibt) return true;
    var d = Math.hypot(o.x - sx, o.z - sz); if (d > 14) return true;
    var bb = L.geometrie(L.TYPEN[o.typ]).boundingBox, s = o.s || 1;
    var gr = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z, bb.max.y - bb.min.y) * s;
    return gr < 1.6 || d > 6 + gr * 0.9;
  });
}
/* Das Riesen-Ding soll immer das Größte sein (der krönende Abschluss) */
function mb(o, alsRiese) {   // kleinste Breite – beim Riesen so, wie der Motor „passt“ rechnet (lange Riesen passen erst später)
  var t = L.TYPEN[o.typ], bb = L.geometrie(t).boundingBox, gx = bb.max.x - bb.min.x, gz = bb.max.z - bb.min.z;
  var m = Math.min(gx, gz); if (alsRiese) m = t.ganz ? Math.max(gx, gz) : Math.max(m, Math.max(gx, gz) * (t.passt || 0));
  return m * (o.s || 1);
}
function bossAmGroessten(w) {
  var boss = null, max = 0;
  w.objekte.forEach(function (o) { if (o.boss) boss = o; else max = Math.max(max, mb(o)); });
  if (!boss) return;
  var b0 = mb(boss, true); if (b0 >= max * 1.1) return;
  boss.s = (boss.s || 1) * max * 1.1 / b0;
  var bb = L.geometrie(L.TYPEN[boss.typ]).boundingBox, rad = Math.hypot(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2 * boss.s;
  // was jetzt unter dem großen Ding stünde, kommt weg
  w.objekte = w.objekte.filter(function (o) {
    if (o === boss || o.bleibt) return true;
    var b = L.geometrie(L.TYPEN[o.typ]).boundingBox, r = Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2 * (o.s || 1);
    return Math.hypot(o.x - boss.x, o.z - boss.z) > rad * 0.8 + r * 0.6;
  });
  // und nicht über den Rand ragen
  var B = w.groesse[0] / 2 - rad * 0.75, T2 = w.groesse[1] / 2 - rad * 0.75;
  boss.x = Math.max(-B, Math.min(B, boss.x)); boss.z = Math.max(-T2, Math.min(T2, boss.z));
}

})();
/* 🕳️ Loch Nimmersatt – Teil 5: Aussehen der Knöpfe, Anzeigen und Seiten (alles mit ln- davor)
   Stand 12.12.2026: „Spiele-Look“ – Spielschrift (LochSchrift = Lilita One), dicke bunte 3D-Knöpfe,
   Logo mit Maskottchen-Loch, hinter den Menüs läuft die echte 3D-Welt. */
(function () {
'use strict';
var L = window.LochTeile;
var F = 'font-family:var(--ls);font-weight:400;font-synthesis:none;letter-spacing:.3px;';
var CSS = [
'.ln-wurzel{position:absolute;inset:0;overflow:hidden;background:radial-gradient(130% 90% at 50% 0%,#3b2a8c 0%,#1d1352 55%,#0f0a2e 100%);color:#fff;font-family:system-ui,"Segoe UI",Roboto,sans-serif;--ls:"LochSchrift","Arial Rounded MT Bold",system-ui,sans-serif;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;touch-action:none}',
'.ln-wurzel *{box-sizing:border-box}',
'.ln-buehne{opacity:0;transition:opacity .9s ease}',
'.ln-buehne.ln-da{opacity:1}',
'.ln-leinwand{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}',
/* :where → zählt nicht bei der Vorrang-Rechnung, damit die Spielschrift der Knöpfe (.ln-knopf usw.) gewinnt */
':where(.ln-wurzel) button{font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}',
'.ln-f{' + F + '}',

/* Knöpfe: dick, bunt, mit Kante unten, die sich beim Drücken eindrückt */
'.ln-knopf{--kante:#24186b;position:relative;display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:56px;padding:12px 20px;border:0;border-radius:18px;' + F + 'font-size:20px;color:#fff;background:linear-gradient(180deg,#6a59d6,#4232a8);box-shadow:0 5px 0 var(--kante),0 8px 16px rgba(0,0,0,.28),inset 0 2px 0 rgba(255,255,255,.28);text-shadow:0 2px 0 rgba(0,0,0,.22);transition:transform .08s,box-shadow .08s}',
'.ln-knopf:active{transform:translateY(4px);box-shadow:0 1px 0 var(--kante),0 2px 6px rgba(0,0,0,.28),inset 0 2px 0 rgba(255,255,255,.28)}',
'.ln-knopf .ln-sym{font-size:26px;line-height:1}',
'.ln-knopf.ln-haupt{--kante:#c2570c;background:linear-gradient(180deg,#ffe86b 0%,#ffc61a 55%,#ff9f1c 100%);color:#4a1d00;text-shadow:0 1px 0 rgba(255,255,255,.5)}',
'.ln-knopf.ln-haupt.ln-gold{--kante:#8a4b00;background:linear-gradient(180deg,#fff6c2 0%,#ffd84a 40%,#f0a400 100%);box-shadow:0 6px 0 var(--kante),0 0 22px 4px rgba(255,214,60,.6)}',
'.ln-schatz-summe{display:flex;align-items:center;justify-content:center;gap:10px;font-size:46px;line-height:1;color:#ffe04a;text-shadow:0 3px 0 #8a4b00,0 0 18px rgba(255,214,60,.6);animation:ln-auf-pop .5s cubic-bezier(.3,1.8,.5,1)}',
'.ln-schatz-summe b{' + F + 'font-weight:400}',
'.ln-knopf.ln-gruen{--kante:#15803d;background:linear-gradient(180deg,#7cf0ad,#2fd16b 55%,#16a34a);color:#063d1a;text-shadow:0 1px 0 rgba(255,255,255,.4)}',
'.ln-knopf.ln-rot{--kante:#9f1239;background:linear-gradient(180deg,#fb7185,#e11d48)}',
'.ln-knopf.ln-breit{width:100%}',
'.ln-knopf[disabled]{opacity:.45;cursor:default}',
'.ln-klein{min-height:46px;padding:8px 14px;font-size:17px;border-radius:15px}',
'.ln-glanz{overflow:hidden}',
'.ln-glanz::after{content:"";position:absolute;top:-10%;bottom:-10%;left:0;width:28%;background:linear-gradient(100deg,rgba(255,255,255,0),rgba(255,255,255,.6),rgba(255,255,255,0));transform:translateX(-160%) skewX(-20deg);animation:ln-glanz 3.4s ease-in-out infinite;pointer-events:none}',
'@keyframes ln-glanz{0%,55%{transform:translateX(-160%) skewX(-20deg)}100%{transform:translateX(420%) skewX(-20deg)}}',
'.ln-atmen{animation:ln-atmen 1.9s ease-in-out infinite}',
'@keyframes ln-atmen{0%,100%{transform:scale(1)}50%{transform:scale(1.035)}}',

/* Seiten (Menüs) – halb durchsichtig, dahinter lebt die Welt */
'.ln-seite{position:absolute;inset:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;touch-action:pan-y;z-index:20;padding:max(12px,env(safe-area-inset-top)) max(14px,env(safe-area-inset-right)) max(20px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));background:linear-gradient(180deg,rgba(20,10,52,.8) 0%,rgba(20,10,52,.6) 45%,rgba(20,10,52,.8) 100%)}',
'.ln-seite.ln-start{background:linear-gradient(180deg,rgba(20,10,52,.9) 0%,rgba(20,10,52,.45) 24%,rgba(20,10,52,0) 38%,rgba(20,10,52,0) 50%,rgba(20,10,52,.5) 64%,rgba(20,10,52,.88) 100%)}',
'.ln-seite.ln-durch{background:rgba(16,8,44,.62)}',
'.ln-seite.ln-ende-seite{background:rgba(16,8,44,.5)}',
'.ln-spalte{max-width:600px;margin:0 auto;display:flex;flex-direction:column;gap:12px}',
/* Seiten vor/nach einer Runde: der große Knopf steht FEST unten (wie bei echten Handyspielen), nie wegscrollen */
'.ln-spalte.ln-mitfuss{min-height:100%;gap:10px}',
'.ln-fuss{position:sticky;bottom:calc(-1 * max(14px,env(safe-area-inset-bottom)));z-index:3;margin:auto -8px calc(-1 * max(14px,env(safe-area-inset-bottom)));padding:16px 8px max(12px,env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:9px;background:linear-gradient(180deg,rgba(24,12,62,0) 0,rgba(24,12,62,.9) 16px,rgba(24,12,62,.96) 100%);border-radius:18px 18px 0 0}',
'.ln-seite.ln-hatfuss{padding-bottom:max(14px,env(safe-area-inset-bottom))}',
'.ln-fuss .ln-spielen{min-height:68px;font-size:30px}',
'.ln-fuss-reihe{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:8px}',
'.ln-knopf.ln-fuss-klein{flex-direction:column;gap:1px;min-height:54px;padding:5px 6px;font-size:15px;line-height:1.1;border-radius:15px;text-align:center}',
'.ln-knopf.ln-fuss-klein .ln-sym{font-size:19px}',
'.ln-knopf.ln-fuss-klein:only-child{flex-direction:row;gap:8px;font-size:17px}',
/* Info vor dem Level: Kopf quer, Regeln als 2×2-Kacheln */
'.ln-info-raster{display:flex;flex-direction:column;gap:10px}',
'.ln-info-kopf.ln-quer{flex-direction:row;align-items:center;gap:14px;text-align:left;padding:12px 14px}',
'.ln-info-kopf.ln-quer .ln-kreis{flex:none;width:72px;height:72px;font-size:38px}',
'.ln-info-text{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:6px}',
'.ln-info-kopf.ln-quer .ln-tt{font-size:clamp(26px,7.6vw,38px)}',
'.ln-info-kopf.ln-quer .ln-tt.ln-tt-lang{font-size:clamp(19px,5.5vw,32px)}',
'.ln-info-kopf.ln-quer .ln-chips{justify-content:flex-start;gap:5px}',
'.ln-info-kopf.ln-quer .ln-chips span{padding:4px 9px;font-size:13px}',
'.ln-info-kopf.ln-quer .ln-hinweis{font-size:13px}',
'.ln-rekord{display:flex;align-items:center;gap:8px}',
'.ln-rekord .ln-grosse-sterne{font-size:22px;gap:2px}',
'.ln-karte.ln-eng{padding:10px 14px}',
'.ln-eng .ln-regel{margin:2px 0;gap:10px}',
'.ln-eng .ln-regel .ln-sym{width:34px;height:34px;border-radius:11px;font-size:19px}',
'.ln-eng .ln-regel span:last-child{font-size:14.5px;line-height:1.3}',
'.ln-eng .ln-regel small{font-size:12.5px;opacity:.85}',
'.ln-sternleiter.ln-eng{gap:3px}',
'.ln-sogehts h3{font-size:18px;margin:0 0 7px}',
'.ln-regeln-raster{display:grid;grid-template-columns:1fr 1fr;gap:7px}',
'.ln-mini{display:flex;align-items:center;gap:8px;padding:7px 9px;border-radius:14px;background:rgba(255,255,255,.09);font-size:13.5px;line-height:1.25;font-weight:600}',
'.ln-mini .ln-sym{flex:none;font-size:22px}',
'.ln-fuss .ln-spielen{font-size:clamp(23px,7.4vw,30px)}',
'@media (max-height:460px) and (min-width:600px){.ln-info-seite .ln-spalte{max-width:920px}.ln-info-raster{display:grid;grid-template-columns:1fr 1fr;align-items:start}.ln-info-raster>.ln-sogehts{grid-column:1 / -1}.ln-sogehts .ln-regeln-raster{grid-template-columns:repeat(4,1fr)}' +
  '.ln-fuss{flex-direction:row;align-items:stretch;padding-top:10px}.ln-fuss>*{flex:1}.ln-fuss .ln-spielen{min-height:54px;font-size:24px}.ln-fuss .ln-knopf.ln-haupt{min-height:54px}.ln-knopf.ln-fuss-klein{min-height:54px}' +
  '.ln-ende-seite .ln-spalte{max-width:820px}}',
'.ln-ein>*{animation:ln-plopp .5s cubic-bezier(.25,1.6,.5,1) backwards;animation-delay:calc(var(--i,0) * 70ms)}',
'@keyframes ln-plopp{from{opacity:0;transform:translateY(22px) scale(.9)}}',
'.ln-kopf{position:sticky;top:calc(-1 * max(12px,env(safe-area-inset-top)));z-index:3;display:flex;align-items:center;gap:10px;min-height:62px;margin:calc(-1 * max(12px,env(safe-area-inset-top))) -8px 0;padding:max(10px,env(safe-area-inset-top)) 8px 10px;background:linear-gradient(180deg,rgba(24,12,62,.97) 78%,rgba(24,12,62,0));border-radius:0 0 18px 18px}',
'.ln-kopf h2{flex:1;min-width:0;margin:0;' + F + 'font-size:clamp(22px,6.4vw,30px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 3px 0 #2b1260,0 0 2px #2b1260}',
'.ln-kopf .ln-taler{flex:none}',
'.ln-kopf h2.ln-lang{font-size:clamp(18px,5.1vw,30px)}',
'@media (max-width:420px){.ln-kopf{gap:7px}.ln-kopf .ln-klein{padding:8px 10px;font-size:16px;gap:5px}.ln-kopf .ln-taler{font-size:16px;padding:5px 10px 5px 7px;gap:4px}.ln-kopf .ln-taler .ln-muenze{width:20px;height:20px}}',
'.ln-taler{display:inline-flex;align-items:center;gap:6px;padding:6px 14px 6px 10px;border-radius:99px;background:linear-gradient(180deg,#3d2a86,#251760);box-shadow:inset 0 0 0 2px rgba(255,214,64,.6),0 3px 0 rgba(0,0,0,.3);color:#ffe04a;' + F + 'font-size:20px;white-space:nowrap;text-shadow:0 2px 0 rgba(0,0,0,.35)}',
'.ln-hinweis{font-size:14px;opacity:.8;line-height:1.4;margin:0}',
'.ln-karte{background:linear-gradient(180deg,rgba(56,38,130,.95),rgba(34,22,90,.95));border-radius:22px;padding:14px 16px;box-shadow:0 5px 0 rgba(12,6,34,.55),inset 0 0 0 2px rgba(255,255,255,.1)}',
'.ln-karte h3{margin:0 0 8px;' + F + 'font-size:21px}',
'.ln-karte p{margin:4px 0;opacity:.92;line-height:1.4}',
'.ln-zeile{display:flex;align-items:center;gap:12px}',
'.ln-zeile>.ln-wachs{flex:1;min-width:0}',

/* Titel-Schriftzug: dicke Kontur + Farbverlauf (zwei Ebenen übereinander) */
'.ln-tt{position:relative;display:inline-block;' + F + 'line-height:1;white-space:nowrap}',
'.ln-tt b{position:absolute;left:0;top:0;right:0;font-weight:400;color:#2b1260;-webkit-text-stroke:.2em #2b1260;filter:drop-shadow(0 .09em 0 #150833)}',
'.ln-tt i{position:relative;font-style:normal;background:linear-gradient(180deg,#fffbd0 0%,#ffe34a 42%,#ffb41e 74%,#ff8a1c 100%);-webkit-background-clip:text;background-clip:text;color:transparent}',
'.ln-tt.ln-pink i{background-image:linear-gradient(180deg,#ffffff 0%,#ffd6ee 34%,#ff7cbd 74%,#ee4795 100%)}',
'.ln-tt.ln-gruen i{background-image:linear-gradient(180deg,#f4ffd8 0%,#b9f56b 45%,#4cd964 100%)}',
'.ln-tt.ln-weiss i{background-image:linear-gradient(180deg,#ffffff 0%,#e8e4ff 60%,#bdb3ff 100%)}',

/* Startseite */
'.ln-startspalte{min-height:100%;max-width:640px;justify-content:space-between;gap:10px}',
'.ln-oberleiste{display:flex;align-items:center;justify-content:space-between;gap:8px}',
'.ln-oberleiste .ln-knopf{min-height:44px;padding:6px 12px;font-size:16px;border-radius:14px}',
'.ln-oberleiste .ln-knopf .ln-sym{font-size:20px}',
'.ln-start-oben{display:flex;flex-direction:column;align-items:center}',
'.ln-start-mitte{flex:1;min-height:8px}',
'.ln-start-unten{display:flex;flex-direction:column;gap:12px}',
'.ln-logo{display:flex;flex-direction:column;align-items:center;animation:ln-schweb 3.4s ease-in-out infinite}',
'@keyframes ln-schweb{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-6px) rotate(-1.5deg)}}',
'.ln-logo .ln-tt1{font-size:min(17vw,9.4vh,86px)}',
'.ln-logo .ln-tt2{font-size:min(10vw,5.6vh,50px);margin-top:-.08em}',
'.ln-unterzeile{margin-top:10px;padding:6px 14px;border-radius:99px;background:rgba(20,10,52,.66);font-size:14.5px;font-weight:700;text-align:center;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.12)}',
/* Maskottchen: schwarzes Loch mit Augen, in das Sachen fallen */
'.ln-maskottchen{position:relative;width:150px;height:54px;margin:34px 0 8px;flex:none}',
'.ln-ml{position:absolute;inset:0;border-radius:50%;background:radial-gradient(closest-side,#000 74%,#070707 86%,rgba(0,0,0,0) 100%);box-shadow:0 0 0 5px #ffd23f,0 0 0 9px rgba(255,210,63,.25),0 0 26px 8px rgba(255,190,40,.4),0 12px 26px rgba(0,0,0,.55)}',
'.ln-auge{position:absolute;top:12px;width:22px;height:19px;border-radius:50%;background:#fff;overflow:hidden;animation:ln-blinz 4.6s infinite}',
'.ln-auge.ln-li{left:44px}.ln-auge.ln-re{right:44px}',
'.ln-auge::after{content:"";position:absolute;width:11px;height:11px;border-radius:50%;background:#140a2a;left:6px;top:5px;animation:ln-guck 6s ease-in-out infinite}',
'@keyframes ln-blinz{0%,46%,52%,100%{transform:scaleY(1)}49%{transform:scaleY(.1)}}',
'@keyframes ln-guck{0%,18%,100%{transform:translate(0,0)}25%,40%{transform:translate(-4px,1px)}50%,68%{transform:translate(4px,1px)}75%,90%{transform:translate(0,3px)}}',
'.ln-mund{position:absolute;left:50%;top:32px;width:30px;height:12px;margin-left:-15px;border-bottom:4px solid #ff6fb5;border-radius:0 0 16px 16px}',
'.ln-fallt{position:absolute;left:50%;top:0;width:0;height:0}',
'.ln-fallt span{position:absolute;left:-18px;top:-44px;font-size:34px;line-height:1;opacity:0;animation:ln-fall 7.5s ease-in infinite;animation-delay:calc(var(--i) * 1.5s)}',
'@keyframes ln-fall{0%{opacity:0;transform:translateY(-14px) rotate(-20deg) scale(1)}3%{opacity:1}14%{opacity:1;transform:translateY(42px) rotate(30deg) scale(.85)}19%{opacity:0;transform:translateY(56px) rotate(60deg) scale(.25)}100%{opacity:0;transform:translateY(56px) scale(.25)}}',
/* der große Spielen-Knopf */
'.ln-spielen{width:100%;min-height:80px;padding:10px 18px;border-radius:24px;font-size:32px;gap:14px}',
'.ln-spielen .ln-sym{font-size:30px}',
'.ln-spielen .ln-wort{display:flex;flex-direction:column;align-items:flex-start;line-height:1}',
'.ln-spielen small{font-size:15px;opacity:.85;margin-top:4px;letter-spacing:.2px}',
'.ln-spielen .ln-welt{font-size:36px;margin-left:auto}',
/* bunte Spielarten-Kacheln */
'.ln-modi{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}',
'@media (min-width:600px){.ln-modi{grid-template-columns:repeat(4,1fr)}}',
'.ln-modus{--a:#7c6cf0;--b:#4b3bc0;--kante:#2b1f80;position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-height:108px;padding:10px 6px 9px;border:0;border-radius:20px;color:#fff;text-align:center;' + F + 'font-size:18px;line-height:1.05;background:linear-gradient(160deg,var(--a),var(--b));box-shadow:0 5px 0 var(--kante),0 8px 16px rgba(0,0,0,.3),inset 0 2px 0 rgba(255,255,255,.35);text-shadow:0 2px 0 rgba(0,0,0,.22);transition:transform .08s,box-shadow .08s}',
'.ln-modus:active{transform:translateY(4px);box-shadow:0 1px 0 var(--kante),0 2px 6px rgba(0,0,0,.3),inset 0 2px 0 rgba(255,255,255,.35)}',
'.ln-modus::before{content:"";position:absolute;left:0;right:0;top:0;height:48%;background:linear-gradient(180deg,rgba(255,255,255,.2),rgba(255,255,255,0));pointer-events:none}',
'.ln-modus .ln-sym{flex:none;width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:26px;background:rgba(255,255,255,.24);box-shadow:inset 0 -3px 0 rgba(0,0,0,.12)}',
'.ln-modus small{display:block;font-family:system-ui,"Segoe UI",Roboto,sans-serif;font-size:12.5px;font-weight:700;opacity:.92;letter-spacing:0;text-shadow:none;line-height:1.2}',
'.ln-m-karte{--a:#4ee6a0;--b:#0e9f6e;--kante:#06603f}',
'.ln-m-duell{--a:#ff8a9a;--b:#e11d48;--kante:#8c0f2e}',
'.ln-m-endlos{--a:#8fd0ff;--b:#2f6fe0;--kante:#173b8a}',
'.ln-modus.ln-zu{--a:#8d84ad;--b:#5c557f;--kante:#26223c;filter:saturate(.7)}',
'.ln-m-tag{--a:#5fd3ff;--b:#0284c7;--kante:#075985}',
/* Leiste unten: Looks, Ausbau, Abzeichen, Einstellungen */
'.ln-dock{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:10px 4px 8px;border-radius:22px;background:rgba(20,10,52,.74);box-shadow:inset 0 0 0 2px rgba(255,255,255,.08)}',
'.ln-dockk{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;border:0;background:none;color:#fff;' + F + 'font-size:14.5px;padding:0;transition:transform .08s;min-width:0}',
'.ln-dockk:active{transform:scale(.9)}',
'.ln-dockk>span:last-child{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
'.ln-dockk .ln-sym{width:52px;height:52px;border-radius:17px;display:flex;align-items:center;justify-content:center;font-size:28px;background:linear-gradient(160deg,var(--a),var(--b));box-shadow:0 4px 0 var(--kante),inset 0 2px 0 rgba(255,255,255,.35)}',
'.ln-d-looks{--a:#ff9ad5;--b:#e0488f;--kante:#8f1d57}',
'.ln-d-ausbau{--a:#ffc46b;--b:#f97316;--kante:#9a3d0b}',
'.ln-d-abz{--a:#ffe680;--b:#e0a800;--kante:#8a6200}',
'.ln-d-einst{--a:#a9b8d6;--b:#5d6f95;--kante:#323e5a}',
'.ln-d-album{--a:#9ef0c4;--b:#10b981;--kante:#065f46}',
/* 🎡 Tages-Glücksrad */
'.ln-startspalte{position:relative}',
'.ln-rad-knopf{position:absolute;z-index:3;top:58px;right:0;border:0;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;padding:0;background:none;color:#fff;' + F + 'font-size:13px;animation:ln-hops 1.3s ease-in-out infinite}',
'.ln-rad-knopf span{width:58px;height:58px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:32px;background:radial-gradient(circle at 35% 30%,#ffc2df,#e0488f 70%);box-shadow:0 4px 0 #8f1d57,0 0 0 3px #fff,0 0 18px rgba(255,120,190,.7)}',
'.ln-rad-knopf b{font-weight:400;padding:1px 8px;border-radius:99px;background:#e0488f;box-shadow:0 2px 0 #8f1d57;white-space:nowrap}',
'.ln-rad-karte{display:flex;flex-direction:column;align-items:center}',
'.ln-rad{position:relative;width:min(78vw,330px);aspect-ratio:1;margin:8px auto 4px}',
'.ln-rad-bild{width:100%;height:100%;display:block;border-radius:50%;box-shadow:0 0 0 6px #4b2fa3,0 0 0 10px #ffd23f,0 10px 30px rgba(0,0,0,.45)}',
'.ln-rad-mitte{position:absolute;left:50%;top:50%;width:22%;height:22%;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3a8,#f5b400 65%,#b97c00);box-shadow:0 4px 0 #7a5200,0 0 0 4px #fff;display:flex;align-items:center;justify-content:center;font-size:min(9vw,40px)}',
'.ln-rad-zeiger{position:absolute;left:50%;top:-14px;width:0;height:0;transform:translateX(-50%);border-left:18px solid transparent;border-right:18px solid transparent;border-top:34px solid #fff;filter:drop-shadow(0 3px 2px rgba(0,0,0,.45))}',
'.ln-rad-info{text-align:center;min-height:2.6em;margin:8px 0 0}',
'.ln-rad-gewinn{' + F + 'font-size:32px;color:#ffd23f;text-shadow:0 3px 0 rgba(0,0,0,.35);display:inline-block;animation:ln-stick .5s both}',
/* 📒 Sticker-Album */
'.ln-album-kopf{text-align:center}',
'.ln-album-zahl{' + F + 'font-size:20px}.ln-album-zahl b{font-size:40px;color:#ffd23f;text-shadow:0 3px 0 rgba(0,0,0,.3)}',
'.ln-album-balken{display:block;height:14px;margin:8px 4px 10px}',
'.ln-album-neu{margin-top:8px;display:inline-block;padding:6px 14px;border-radius:99px;background:#10b981;color:#fff;' + F + 'font-size:15px;animation:ln-hops 1.3s ease-in-out infinite}',
'.ln-album-sprung{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}',
'.ln-album-chip{border:0;border-radius:99px;padding:6px 11px;background:rgba(255,255,255,.12);color:#fff;font-size:17px;cursor:pointer;box-shadow:inset 0 0 0 2px rgba(255,255,255,.12)}',
'.ln-album-chip b{' + F + 'font-size:13px;opacity:.85}',
'.ln-album-chip.ln-voll{background:linear-gradient(180deg,#ffe680,#e0a800);color:#4a2a00}',
'.ln-album-seite h3{display:flex;align-items:center;gap:6px;scroll-margin-top:70px}',
'.ln-album-stand{margin-left:auto;font-size:14px;opacity:.85;padding:3px 10px;border-radius:99px;background:rgba(255,255,255,.1)}',
'.ln-album-seite.ln-voll{box-shadow:inset 0 0 0 3px #ffd23f,0 0 22px rgba(255,210,63,.35)}',
'.ln-album-seite.ln-voll .ln-album-stand{background:#ffd23f;color:#4a2a00;opacity:1}',
'.ln-album-seite>.ln-knopf{margin-top:12px}',
/* 📅 Wochen-Aufgaben + 🏆 Große Ziele (oben im Album) */
'.ln-ziel-karte h3{display:flex;align-items:center;gap:6px;margin:0 0 6px}.ln-ziel-karte .ln-album-stand{font-size:12px}',
'.ln-woche-karte{background:linear-gradient(180deg,rgba(16,185,129,.22),rgba(20,10,52,.55));box-shadow:inset 0 0 0 2px rgba(110,231,183,.45)}',
'.ln-ziel{display:flex;align-items:center;gap:10px;padding:8px 4px;border-top:1px solid rgba(255,255,255,.08)}',
'.ln-ziel:first-of-type{border-top:0}',
'.ln-ziel-sym{flex:none;width:44px;height:44px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:24px;background:rgba(255,255,255,.1);box-shadow:inset 0 -3px 0 rgba(0,0,0,.2)}',
'.ln-ziel .ln-wachs{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}',
'.ln-ziel b{' + F + 'font-weight:400;font-size:16.5px;line-height:1.1;display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
'.ln-ziel small{font-size:12px;line-height:1.2;opacity:.85}',
'.ln-ziel .ln-a-balken{height:8px}',
'.ln-ziel-stufen{display:inline-flex;gap:1px;font-size:13px}.ln-ziel-stufen i{font-style:normal;filter:grayscale(1);opacity:.35}.ln-ziel-stufen i.ln-an{filter:none;opacity:1}',
'.ln-ziel-ok{flex:none;font-weight:800;font-size:13px;padding:4px 9px;border-radius:99px;background:rgba(255,255,255,.12);white-space:nowrap}',
'.ln-ziel .ln-knopf{flex:none;min-height:42px;padding:6px 10px;font-size:15px}',
'.ln-ziel.ln-erledigt{opacity:.7}.ln-ziel.ln-erledigt .ln-ziel-ok{background:rgba(74,222,128,.3)}',
'.ln-ziel-karte>.ln-knopf{margin-top:8px}.ln-ziel-karte>.ln-hinweis{margin-top:6px}',
'.ln-sticker-raster{display:grid;grid-template-columns:repeat(auto-fill,minmax(82px,1fr));gap:8px}',
'.ln-sticker{position:relative;border:0;padding:4px 2px 6px;border-radius:16px;background:linear-gradient(170deg,#fffdf4,#f1e9ff);color:#2a1a5e;display:flex;flex-direction:column;align-items:center;cursor:pointer;' +
  'box-shadow:0 3px 0 rgba(0,0,0,.25),inset 0 0 0 3px #fff;transform:rotate(var(--r,0deg));transition:transform .1s;min-width:0}',
'.ln-sticker:nth-child(3n){--r:-2deg}.ln-sticker:nth-child(3n+1){--r:1.5deg}',
'.ln-sticker:active{transform:scale(.92)}',
'.ln-st-bild{width:100%;max-width:84px;aspect-ratio:1;object-fit:contain;display:block}',
'.ln-st-bild:not([src]){visibility:hidden}',
'.ln-st-name{' + F + 'font-size:11.5px;line-height:1.1;text-align:center;max-width:100%;overflow:hidden;padding:0 2px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow-wrap:break-word;-webkit-hyphens:auto;hyphens:auto}',
'.ln-st-zahl{position:absolute;top:3px;right:4px;font-size:11px;padding:1px 6px;border-radius:99px;background:#2a1a5e;color:#fff}',
'.ln-st-krone{position:absolute;top:1px;left:4px;font-style:normal;font-size:16px}',
'.ln-sticker.ln-boss-st{background:linear-gradient(170deg,#fff7c2,#ffd86b);box-shadow:0 3px 0 rgba(0,0,0,.25),inset 0 0 0 3px #ffe9a6}',
'.ln-sticker.ln-fehlt{background:rgba(255,255,255,.08);box-shadow:inset 0 0 0 2px rgba(255,255,255,.14);color:rgba(255,255,255,.55);transform:none}',
'.ln-sticker.ln-fehlt .ln-st-bild{filter:brightness(0) invert(1);opacity:.16}',
'.ln-ende-sticker{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;margin:2px 0 6px}',
'.ln-ende-sticker .ln-st-bild{width:46px;height:46px;border-radius:12px;background:linear-gradient(170deg,#fffdf4,#f1e9ff);box-shadow:inset 0 0 0 2px #fff,0 2px 0 rgba(0,0,0,.25);animation:ln-stick .5s both}',
'@keyframes ln-stick{0%{transform:scale(.2) rotate(-20deg);opacity:0}70%{transform:scale(1.15) rotate(4deg);opacity:1}100%{transform:scale(1) rotate(0)}}',
'.ln-ende-sticker span{' + F + 'font-size:15px;color:#9ef0c4}',
'.ln-punkt{position:absolute;top:-6px;left:calc(50% + 14px);min-width:22px;height:22px;padding:0 6px;border-radius:99px;background:#ff3b5c;color:#fff;font-size:13px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 0 rgba(0,0,0,.35),0 0 0 2px #fff;animation:ln-hops 1.3s ease-in-out infinite}',
'@keyframes ln-hops{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}',
'@keyframes ln-schild-hops{0%,100%{transform:translate(-50%,-100%)}50%{transform:translate(-50%,calc(-100% - 5px))}}',

/* Level-Karte: ein Weg, der nach oben führt */
'.ln-weg{position:relative;width:100%;max-width:520px;margin:4px auto 0}',
'.ln-weg svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none}',
'.ln-knoten{position:absolute;width:96px;margin-left:-48px;display:flex;flex-direction:column;align-items:center;gap:6px;border:0;background:none;color:#fff;padding:0;' + F + '}',
'.ln-kreis{--a:#8b7bff;--b:#4b3bc0;--kante:#2b1f80;position:relative;width:72px;height:72px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:34px;background:radial-gradient(circle at 36% 30%,var(--a),var(--b));box-shadow:0 6px 0 var(--kante),0 10px 18px rgba(0,0,0,.35),inset 0 3px 0 rgba(255,255,255,.45);transition:transform .08s}',
'.ln-knoten:active .ln-kreis{transform:translateY(4px) scale(.96)}',
'.ln-wz-mini{position:absolute;left:-9px;top:-7px;width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,#ff6f3c,#ffc23a);border:2px solid #fff;font-size:16px;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 0 rgba(0,0,0,.3)}',
'.ln-nr{position:absolute;right:-8px;bottom:-6px;min-width:32px;height:30px;padding:0 7px;border-radius:99px;background:#fff;color:#2b1260;font-size:18px;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 0 rgba(0,0,0,.3)}',
'.ln-knoten .ln-st{font-size:17px;letter-spacing:1px;color:#ffe04a;text-shadow:0 2px 0 rgba(0,0,0,.5);font-family:system-ui,sans-serif}',
'.ln-knoten .ln-st i{font-style:normal;color:rgba(255,255,255,.35)}',
'.ln-knoten.ln-zu .ln-kreis{--a:#77729a;--b:#3e3a5e;--kante:#24223a;font-size:28px}',
'.ln-knoten.ln-zu .ln-nr{background:#9a96b8}',
'.ln-knoten.ln-jetzt .ln-kreis{width:84px;height:84px;font-size:40px;box-shadow:0 6px 0 var(--kante),0 0 0 5px #fff,0 0 30px 10px rgba(255,224,74,.75);animation:ln-hops 1.4s ease-in-out infinite}',
'.ln-hier{position:absolute;left:50%;bottom:calc(100% + 8px);transform:translateX(-50%);padding:5px 12px;border-radius:99px;background:#ffd23f;color:#4a1d00;font-size:15px;white-space:nowrap;box-shadow:0 3px 0 #c2570c}',
'.ln-hier::after{content:"";position:absolute;left:50%;top:100%;margin-left:-7px;border:7px solid transparent;border-top-color:#ffd23f}',
'.ln-schild{position:absolute;left:50%;transform:translate(-50%,-50%);padding:8px 16px;border-radius:16px;background:linear-gradient(180deg,#ffe680,#f5b400);color:#4a2a00;' + F + 'font-size:17px;white-space:nowrap;box-shadow:0 4px 0 #9a6a00,0 8px 16px rgba(0,0,0,.3);text-align:center}',
'.ln-schild small{display:block;font-family:system-ui,sans-serif;font-weight:700;font-size:12px;opacity:.8}',
'.ln-w-obst{--a:#ff8f8f;--b:#e0344f;--kante:#8e1630}',
'.ln-w-strand{--a:#7ff0de;--b:#0ea5a4;--kante:#0b6363}',
'.ln-w-dorf{--a:#ffc98c;--b:#f97316;--kante:#9a3d0b}',
'.ln-w-hof{--a:#ffe878;--b:#d19a06;--kante:#7c5306}',
'.ln-w-suess{--a:#ffb8de;--b:#ec4899;--kante:#9d174d}',
'.ln-w-stadt{--a:#a8d2ff;--b:#3b82f6;--kante:#1e3a8a}',
'.ln-w-zimmer{--a:#c9f2a6;--b:#65a30d;--kante:#365314}',
'.ln-w-baustelle{--a:#e7e5e4;--b:#78716c;--kante:#292524}',
'.ln-w-weihnacht{--a:#fff1f1;--b:#c81e1e;--kante:#6b0f0f}',
'.ln-w-weltraum{--a:#d4c4ff;--b:#7c3aed;--kante:#3b0f80}',
'.ln-w-schatz{--a:#fff3a6;--b:#e9a800;--kante:#7a4b00}',
'.ln-w-parade{--a:#ffc4dd;--b:#ff4f8b;--kante:#8a1240}',
'.ln-w-spielplatz{--a:#b8f0e6;--b:#14b8a6;--kante:#115e59}',
'.ln-w-supermarkt{--a:#ffd0c2;--b:#f4511e;--kante:#8c2a0c}',
'.ln-w-bahnhof{--a:#c7d2fe;--b:#4f46e5;--kante:#312e81}',
'.ln-w-rummel{--a:#f5d0fe;--b:#c026d3;--kante:#701a75}',
'.ln-parade-reihe{display:flex;flex-wrap:wrap;justify-content:center;gap:2px 4px;font-size:22px;line-height:1.2;margin:2px 0 4px}',/* 💎 Bonus-Knoten (Schatzkammer) neben dem Weg */
'.ln-knoten.ln-bonus{width:84px;margin-left:-42px;gap:3px}',
'.ln-knoten.ln-bonus .ln-kreis{width:58px;height:58px;font-size:28px;border-radius:18px;transform:rotate(-6deg)}',
'.ln-knoten.ln-bonus.ln-neu .ln-kreis{box-shadow:0 5px 0 var(--kante),0 0 0 4px #fff,0 0 26px 8px rgba(255,214,60,.85);animation:ln-hops 1.2s ease-in-out infinite}',
'.ln-knoten.ln-bonus .ln-st{font-size:13px;letter-spacing:0;padding:2px 8px;border-radius:99px;background:rgba(20,10,52,.75);color:#ffe04a}',
'.ln-knoten.ln-bonus.ln-zu .ln-kreis{--a:#8d84ad;--b:#4a4470;--kante:#26223c;font-size:22px}',
/* 🎉 Große Sause: buntes Band quer über den Weg + Endbild „So groß wie …“ */
'.ln-w-sause{--a:#ffe08a;--b:#ff5f7e;--kante:#9a1f3a}',
'.ln-sause-band{position:absolute;left:50%;transform:translate(-50%,-50%) rotate(-2deg);display:flex;align-items:center;gap:10px;width:min(330px,88%);padding:7px 12px 7px 10px;border:3px solid #fff;border-radius:20px;background:linear-gradient(100deg,#ff4f8b,#ff8a3c 55%,#ffc928);color:#fff;' + F + 'font-size:19px;line-height:1.05;text-align:left;box-shadow:0 5px 0 #a3204f,0 10px 22px rgba(0,0,0,.35);text-shadow:0 2px 0 rgba(0,0,0,.25);cursor:pointer;z-index:2}',
'.ln-sause-band .ln-sb-sym{font-size:30px;line-height:1}',
'.ln-sause-band small{display:block;font-family:system-ui,sans-serif;font-weight:800;font-size:12.5px;text-shadow:none;opacity:.95;margin-top:2px}',
'.ln-sause-band .ln-sb-rechts{margin-left:auto;padding:4px 10px;border-radius:99px;background:rgba(60,8,40,.38);font-size:14px;white-space:nowrap;text-shadow:none}',
'.ln-sause-band.ln-neu{animation:ln-band-hops 1.3s ease-in-out infinite}',
'@keyframes ln-band-hops{0%,100%{transform:translate(-50%,-50%) rotate(-2deg)}50%{transform:translate(-50%,calc(-50% - 5px)) rotate(-2deg) scale(1.03)}}',
'.ln-sause-band.ln-zu{background:linear-gradient(100deg,#8d84ad,#5c557f);box-shadow:0 5px 0 #26223c,0 10px 22px rgba(0,0,0,.3)}',
'.ln-sause-band:active{transform:translate(-50%,calc(-50% + 3px)) rotate(-2deg)}',
'.ln-sause-gross{display:flex;align-items:center;justify-content:center;gap:12px;margin:6px 0 2px;padding:8px 14px;border-radius:18px;background:linear-gradient(100deg,rgba(255,79,139,.28),rgba(255,201,40,.28));box-shadow:inset 0 0 0 2px rgba(255,255,255,.5)}',
'.ln-sause-gross .ln-sg-sym{font-size:52px;line-height:1;animation:ln-stick .6s .3s both}',
'.ln-sause-gross small{display:block;font-size:13px;opacity:.85}',
'.ln-sause-gross b{display:block;' + F + 'font-size:22px;line-height:1.1}',
'.ln-sause-gross em{display:block;font-style:normal;font-weight:800;font-size:13px;color:#ffe04a;margin-top:3px}',

/* Level-Start */
'.ln-info-kopf{display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center}',
'.ln-info-kopf .ln-kreis{width:104px;height:104px;font-size:56px}',
'.ln-info-kopf .ln-tt{font-size:clamp(34px,10vw,46px)}',
'.ln-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}',
'.ln-chips span{padding:5px 11px;border-radius:99px;background:rgba(255,255,255,.13);font-weight:700;font-size:14.5px}',
'.ln-grosse-sterne{display:flex;gap:6px;font-size:34px;line-height:1}',
'.ln-grosse-sterne span{filter:drop-shadow(0 3px 0 rgba(0,0,0,.35))}',
'.ln-grosse-sterne span.ln-aus{filter:grayscale(1) brightness(.5)}',
'.ln-regel{display:flex;align-items:center;gap:12px;margin:8px 0}',
'.ln-regel .ln-sym{flex:none;width:44px;height:44px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:24px;background:rgba(255,255,255,.14)}',
'.ln-regel span:last-child{line-height:1.35;font-size:15.5px}',
'.ln-boss{background:linear-gradient(180deg,rgba(255,214,64,.28),rgba(255,160,20,.18));box-shadow:inset 0 0 0 2px rgba(255,214,64,.6)}',

/* Ausbau + Looks */
'.ln-ware{display:flex;align-items:center;gap:12px;padding:12px;border-radius:20px;background:linear-gradient(180deg,rgba(56,38,130,.95),rgba(34,22,90,.95));box-shadow:0 5px 0 rgba(12,6,34,.55),inset 0 0 0 2px rgba(255,255,255,.1)}',
'.ln-ware .ln-sym{flex:none;width:56px;height:56px;border-radius:18px;display:flex;align-items:center;justify-content:center;font-size:32px;background:linear-gradient(160deg,var(--a,#ffc46b),var(--b,#f97316));box-shadow:0 4px 0 var(--kante,#9a3d0b),inset 0 2px 0 rgba(255,255,255,.35)}',
'.ln-ware b{' + F + 'font-size:20px}',
'.ln-punkte{display:flex;gap:5px;margin-top:6px}',
'.ln-punkte i{width:22px;height:10px;border-radius:5px;background:rgba(255,255,255,.18)}',
'.ln-punkte i.ln-an{background:linear-gradient(180deg,#9dffb8,#22c55e);box-shadow:0 0 8px rgba(74,222,128,.6)}',
'.ln-looks{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:12px}',
'.ln-look{--kante:rgba(12,6,34,.6);position:relative;display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px 8px;border:0;border-radius:20px;background:linear-gradient(180deg,rgba(56,38,130,.95),rgba(34,22,90,.95));color:#fff;' + F + 'font-size:17px;box-shadow:0 5px 0 var(--kante),inset 0 0 0 2px rgba(255,255,255,.1);transition:transform .08s}',
'.ln-look:active{transform:translateY(3px)}',
'.ln-look.ln-gewaehlt{box-shadow:0 5px 0 #c2570c,inset 0 0 0 3px #ffd23f,0 0 22px rgba(255,210,63,.45)}',
'.ln-look.ln-teuer{opacity:.62}',
'.ln-look small{font-family:system-ui,sans-serif;font-weight:800;font-size:13px;padding:3px 10px;border-radius:99px;background:rgba(255,255,255,.14)}',
'.ln-look.ln-gewaehlt small{background:#22c55e}',
'.ln-lochbild{width:92px;height:76px;border-radius:18px;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 40% 30%,#8fe37a,#3f9b3a);box-shadow:inset 0 -4px 0 rgba(0,0,0,.15)}',
'.ln-lochbild i{width:54px;height:40px;border-radius:50%;background:#000;box-shadow:0 0 0 5px var(--rand,#111),0 0 16px 6px var(--schein,transparent)}',
'.ln-regenbogen .ln-lochbild i{animation:ln-regen 3s linear infinite}',
'@keyframes ln-regen{0%{box-shadow:0 0 0 5px #ff4d4d,0 0 16px 6px #ff4d4d88}25%{box-shadow:0 0 0 5px #ffd84d,0 0 16px 6px #ffd84d88}50%{box-shadow:0 0 0 5px #4ade80,0 0 16px 6px #4ade8088}75%{box-shadow:0 0 0 5px #60a5fa,0 0 16px 6px #60a5fa88}100%{box-shadow:0 0 0 5px #ff4d4d,0 0 16px 6px #ff4d4d88}}',

/* Abzeichen */
'.ln-abz{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}',
'.ln-abz>div{display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center;padding:14px 8px 12px;border-radius:20px;background:linear-gradient(180deg,rgba(56,38,130,.95),rgba(34,22,90,.95));box-shadow:0 5px 0 rgba(12,6,34,.55),inset 0 0 0 2px rgba(255,255,255,.1)}',
'.ln-abz b{' + F + 'font-size:17px}',
'.ln-medaille{width:62px;height:62px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:32px;background:radial-gradient(circle at 36% 30%,#fff3a8,#f5b400 60%,#b97c00);box-shadow:0 4px 0 #7a5200,inset 0 0 0 4px rgba(255,255,255,.35),0 0 18px rgba(255,210,63,.5)}',
'.ln-medaille.ln-nicht{background:radial-gradient(circle at 36% 30%,#6d6890,#37334f);box-shadow:0 4px 0 #1f1c30,inset 0 0 0 4px rgba(255,255,255,.08);filter:grayscale(1);opacity:.7}',
'.ln-abz small{opacity:.82;font-size:13px}',

/* Schalter in den Einstellungen */
'.ln-schalter{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:20px;background:linear-gradient(180deg,rgba(56,38,130,.95),rgba(34,22,90,.95));box-shadow:0 5px 0 rgba(12,6,34,.55),inset 0 0 0 2px rgba(255,255,255,.1);' + F + 'font-size:20px;border:0;color:#fff;width:100%;text-align:left;transition:transform .08s}',
'.ln-schalter:active{transform:translateY(3px)}',
'.ln-schalter .ln-sym{flex:none;width:46px;height:46px;border-radius:15px;display:flex;align-items:center;justify-content:center;font-size:26px;background:rgba(255,255,255,.14)}',
'.ln-schalter span.ln-wachs{flex:1}',
'.ln-kipp{width:62px;height:34px;border-radius:99px;background:rgba(255,255,255,.2);position:relative;transition:background .2s;flex:none;box-shadow:inset 0 2px 4px rgba(0,0,0,.3)}',
'.ln-kipp::after{content:"";position:absolute;top:3px;left:3px;width:28px;height:28px;border-radius:50%;background:#fff;transition:left .2s;box-shadow:0 2px 3px rgba(0,0,0,.3)}',
'.ln-kipp.ln-an{background:#22c55e}',
'.ln-kipp.ln-an::after{left:31px}',
'.ln-wahl{display:flex;gap:10px;flex-wrap:wrap}',
'.ln-wahl .ln-knopf.ln-an{--kante:#c2570c;background:linear-gradient(180deg,#ffe86b,#ffb21a);color:#4a1d00;text-shadow:none}',
'.ln-rueckfrage{border:2px solid rgba(251,113,133,.7)}',
'.ln-rueckfrage h3{margin:0 0 6px}',
'.ln-weg-liste{margin:6px 0 10px;padding-left:4px;list-style:none;display:grid;gap:4px;font-weight:700}',
'.ln-rueckfrage .ln-wahl{margin-top:10px}',
'.ln-rueckfrage .ln-wahl .ln-knopf{flex:1 1 140px}',

/* Spiel-Anzeige oben */
'.ln-spielui{position:absolute;inset:0;pointer-events:none;z-index:5;overflow:hidden}',
'.ln-spielui .ln-knopf{pointer-events:auto}',
'.ln-hud{position:absolute;left:0;right:0;top:0;z-index:10;display:flex;align-items:flex-start;gap:8px;padding:max(8px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) 0 max(10px,env(safe-area-inset-left));pointer-events:none}',
'.ln-hud .ln-knopf{--kante:rgba(0,0,0,.35);pointer-events:auto;min-height:50px;padding:6px 12px;font-size:16px;border-radius:16px;background:rgba(20,10,52,.62);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}',
'.ln-hud-mitte{flex:1;min-width:0;max-width:560px;margin:0 auto;display:flex;flex-direction:column;align-items:stretch;gap:4px;padding:7px 10px 6px;border-radius:16px;background:rgba(20,10,52,.58);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}',
'.ln-balken{position:relative;height:20px;border-radius:99px;background:rgba(10,6,30,.55);box-shadow:inset 0 0 0 2px rgba(255,255,255,.25);overflow:visible}',
'.ln-balken-fuell{position:absolute;left:2px;top:2px;bottom:2px;border-radius:99px;background:linear-gradient(90deg,#4ade80,#a3e635);width:0;transition:width .25s}',
'.ln-marke{position:absolute;top:50%;transform:translate(-50%,-50%);font-size:20px;filter:grayscale(1) brightness(.75);transition:filter .3s,transform .3s}',
'.ln-marke.ln-an{filter:none;transform:translate(-50%,-50%) scale(1.25)}',
'.ln-info{display:flex;justify-content:space-between;gap:8px;font-size:16px;text-shadow:0 1px 3px rgba(0,0,0,.8);white-space:nowrap}',
'.ln-groesse-balken{height:6px;border-radius:9px;background:rgba(10,6,30,.5);overflow:hidden}',
'.ln-groesse-balken i{display:block;height:100%;width:0;background:#ffd54a;border-radius:9px;transition:width .2s}',
'.ln-zeit{pointer-events:none;min-width:84px;text-align:center;padding:10px 12px;border-radius:16px;background:rgba(20,10,52,.58);font-size:24px;-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}',
'.ln-zeit.ln-knapp{background:#dc2626;animation:ln-puls .5s ease-in-out infinite alternate}',
'@keyframes ln-puls{to{transform:scale(1.08)}}',
'.ln-buffs{position:absolute;left:50%;transform:translateX(-50%);top:calc(max(8px,env(safe-area-inset-top)) + 84px);display:flex;gap:8px;z-index:10;pointer-events:none}',
'.ln-buffs span{padding:4px 10px;border-radius:99px;background:rgba(20,10,52,.62);font-size:16px}',
'.ln-mehr-welt{position:absolute;right:max(10px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));z-index:11}',

/* Meldungen + Zahlen */
'.ln-meldung{position:absolute;left:50%;top:30%;transform:translate(-50%,-50%);z-index:12;pointer-events:none;font-size:34px;text-align:center;white-space:nowrap;text-shadow:0 3px 0 #2b1260,0 0 3px #2b1260,0 0 18px rgba(0,0,0,.5);animation:ln-pop 1.8s ease-out forwards}',
'.ln-meldung.ln-weg{animation:none;opacity:0;transition:opacity .2s}',
'.ln-meldung small{display:block;font-size:19px;opacity:.95;white-space:normal;width:min(88vw,480px);margin:2px auto 0}',
'@keyframes ln-pop{0%{transform:translate(-50%,-50%) scale(.3);opacity:0}12%{transform:translate(-50%,-50%) scale(1.15);opacity:1}22%{transform:translate(-50%,-50%) scale(1)}80%{opacity:1}100%{transform:translate(-50%,-80%) scale(1);opacity:0}}',
'.ln-serie{position:absolute;left:50%;top:calc(max(8px,env(safe-area-inset-top)) + 118px);transform:translateX(-50%);z-index:11;pointer-events:none;font-size:24px;color:#ffd54a;text-shadow:0 2px 0 #2b1260,0 0 2px #2b1260;white-space:nowrap}',
'.ln-serie.ln-neu{animation:ln-hopp .25s ease-out}',
'@keyframes ln-hopp{from{transform:translateX(-50%) scale(1.4)}to{transform:translateX(-50%) scale(1)}}',
'.ln-plus{position:absolute;z-index:9;pointer-events:none;font-size:18px;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.55),0 0 6px rgba(0,0,0,.5);transform:translate(-50%,-50%);animation:ln-hoch 1s ease-out forwards;white-space:nowrap}',
'.ln-plus.ln-gross{font-size:28px;color:#ffd54a}',
'@keyframes ln-hoch{0%{opacity:0;margin-top:0}15%{opacity:1}100%{opacity:0;margin-top:-70px}}',
'.ln-pfeil{position:absolute;z-index:9;width:56px;height:56px;margin:-28px 0 0 -28px;pointer-events:none;display:none}',
'.ln-pfeil b{position:absolute;inset:6px;border-radius:50%;background:rgba(255,200,40,.92);display:flex;align-items:center;justify-content:center;font-size:24px;box-shadow:0 3px 10px rgba(0,0,0,.4)}',
'.ln-pfeil i{position:absolute;left:50%;top:50%;width:0;height:0;border-left:10px solid transparent;border-right:10px solid transparent;border-bottom:16px solid rgba(255,200,40,.95);transform-origin:50% 0}',
'.ln-lieb{position:absolute;left:max(10px,env(safe-area-inset-left));top:calc(max(8px,env(safe-area-inset-top)) + 72px);z-index:10;pointer-events:none;display:flex;align-items:center;gap:6px;padding:4px 10px 4px 5px;border-radius:99px;background:linear-gradient(180deg,rgba(255,154,213,.95),rgba(224,72,143,.95));box-shadow:0 3px 0 #8f1d57,0 6px 14px rgba(0,0,0,.25);color:#fff;' + F + '}',
'.ln-lieb-karte{background:linear-gradient(180deg,rgba(255,154,213,.22),rgba(224,72,143,.18));box-shadow:inset 0 0 0 2px rgba(255,154,213,.5)}.ln-lieb-karte b{color:#ffc2df}',
'.ln-wuerze-karte{background:linear-gradient(180deg,rgba(255,154,92,.26),rgba(214,80,40,.2));box-shadow:inset 0 0 0 2px rgba(255,170,110,.6)}.ln-wuerze-karte b{color:#ffd2b0}',
/* 🌶️ Würze: großes Schild zum Start + kleines Schildchen rechts oben unter der Uhr */
'.ln-wuerze-schild{position:absolute;left:50%;top:24%;transform:translate(-50%,-50%) rotate(-2deg);display:flex;align-items:center;gap:12px;width:min(370px,90%);padding:10px 16px 11px 12px;border:3px solid #fff;border-radius:22px;background:linear-gradient(100deg,#ff6f3c,#ffa62e 58%,#ffd34a);color:#fff;' + F + 'text-align:left;box-shadow:0 6px 0 #a3461f,0 12px 26px rgba(0,0,0,.35);text-shadow:0 2px 0 rgba(0,0,0,.25);pointer-events:none;z-index:12;animation:ln-ws-rein .55s cubic-bezier(.2,1.5,.4,1) both}',
'.ln-wuerze-schild.ln-weg{animation:ln-ws-raus .4s ease-in both}',
'@keyframes ln-ws-rein{0%{opacity:0;transform:translate(-50%,-50%) rotate(-8deg) scale(.3)}100%{opacity:1;transform:translate(-50%,-50%) rotate(-2deg) scale(1)}}',
'@keyframes ln-ws-raus{0%{opacity:1;transform:translate(-50%,-50%) rotate(-2deg) scale(1)}100%{opacity:0;transform:translate(-50%,-110%) rotate(-2deg) scale(.85)}}',
'.ln-wuerze-schild .ln-ws-sym{font-size:44px;line-height:1;flex:none}',
'.ln-wuerze-schild small{display:block;font-family:system-ui,sans-serif;font-weight:800;font-size:12px;letter-spacing:.2px;text-shadow:none;opacity:.95}',
'.ln-wuerze-schild b{display:block;font-weight:400;font-size:25px;line-height:1.05}',
'.ln-wuerze-schild em{display:block;font-style:normal;font-family:system-ui,sans-serif;font-weight:700;font-size:13.5px;line-height:1.25;text-shadow:none;margin-top:3px}',
'.ln-wuerze-chip{position:absolute;right:max(10px,env(safe-area-inset-right));top:calc(max(8px,env(safe-area-inset-top)) + 60px);z-index:10;pointer-events:none;padding:4px 11px 5px;border-radius:99px;background:linear-gradient(100deg,#ff6f3c,#ffa62e);color:#fff;' + F + 'font-size:14px;white-space:nowrap;box-shadow:0 3px 0 #a3461f,0 4px 10px rgba(0,0,0,.25);text-shadow:0 1px 0 rgba(0,0,0,.25)}',
/* 💥 Durchbruch: rotes Schild + Prozent-Schildchen der Nachbar-Welt */
'.ln-durch-schild{background:linear-gradient(100deg,#e8344f,#ff6a3c 55%,#ffb02e);box-shadow:0 6px 0 #8f1830,0 12px 26px rgba(0,0,0,.35)}',
'.ln-ring-chip{position:absolute;right:max(10px,env(safe-area-inset-right));top:calc(max(8px,env(safe-area-inset-top)) + 60px);z-index:10;pointer-events:none;padding:4px 11px 5px;border-radius:99px;background:linear-gradient(100deg,#e8344f,#ff7a3c);color:#fff;' + F + 'font-size:14px;white-space:nowrap;box-shadow:0 3px 0 #8f1830,0 4px 10px rgba(0,0,0,.25);text-shadow:0 1px 0 rgba(0,0,0,.25)}',
'.ln-ring-chip.ln-tiefer{top:calc(max(8px,env(safe-area-inset-top)) + 94px)}',
'@media (max-height:460px){.ln-ring-chip{top:54px;font-size:12.5px}.ln-ring-chip.ln-tiefer{top:84px}}',
/* 🧭 Spielarten: türkis-blaues Schild + Schildchen, Weggabelung auf der Level-Seite */
'.ln-art-schild{background:linear-gradient(100deg,#13a3c4,#2f7cf0 55%,#7c5cff);box-shadow:0 6px 0 #1b3f8f,0 12px 26px rgba(0,0,0,.35)}',
'.ln-art-chip{background:linear-gradient(100deg,#13a3c4,#2f7cf0);box-shadow:0 3px 0 #1b3f8f,0 4px 10px rgba(0,0,0,.25)}',
'.ln-gabel-karte{background:linear-gradient(180deg,rgba(60,170,255,.24),rgba(90,70,230,.2));box-shadow:inset 0 0 0 2px rgba(120,190,255,.55)}.ln-gabel-karte h3{margin:0 0 6px}',
'.ln-gabel{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
'.ln-gabel-art{display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:3px;padding:9px 10px;border:0;border-radius:16px;background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 2px rgba(255,255,255,.12);min-width:0;color:inherit;font:inherit;cursor:pointer;transition:transform .08s,background .15s}',
'.ln-gabel-art:hover{background:rgba(255,255,255,.17)}.ln-gabel-art:active{transform:scale(.97)}',
'.ln-gabel-art .ln-ga-sym{font-size:30px;line-height:1}.ln-gabel-art b{' + F + 'font-weight:400;font-size:19px}.ln-gabel-art small{font-size:12.5px;line-height:1.25;opacity:.95}',
'.ln-gabel-art i{font-style:normal;font-size:11.5px;opacity:.85;margin-top:2px}',
'.ln-zwei-los{display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%}.ln-zwei-los .ln-knopf{min-width:0;width:100%;padding-left:8px;padding-right:8px}',
'.ln-zwei-los .ln-knopf.ln-haupt,.ln-fuss .ln-zwei-los .ln-spielen{background:linear-gradient(180deg,var(--a),var(--b));color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.28);font-size:clamp(17px,5.2vw,25px);gap:6px}',
'.ln-zwei-los .ln-knopf .ln-sym{font-size:1.15em}',
'.ln-gabel-art{border-left:5px solid var(--b)}',
'.ln-gabel-mini{left:auto;right:-9px;background:linear-gradient(135deg,#13a3c4,#7c5cff)}',
'.ln-sa-wettlauf{--a:#ff9a6b;--b:#ef4444;--kante:#8c1d1d}.ln-sa-aufraeumer{--a:#6ee7b7;--b:#10b981;--kante:#065f46}',
'.ln-sa-sammeln{--a:#fde68a;--b:#f59e0b;--kante:#8a5200}.ln-sa-riesenjagd{--a:#c4b5fd;--b:#7c3aed;--kante:#4a1d96}',
'@media (max-height:460px){.ln-wuerze-chip{top:54px;font-size:12.5px}.ln-wuerze-schild{top:30%}.ln-wuerze-schild b{font-size:21px}.ln-wuerze-schild .ln-ws-sym{font-size:36px}}',
'.ln-lieb-sym{width:34px;height:34px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;font-size:21px}',
'.ln-lieb>span:last-child{display:flex;flex-direction:column;line-height:1}.ln-lieb small{font-size:11px;opacity:.95}.ln-lieb b{font-weight:400;font-size:19px}',
'.ln-lieb.ln-neu{animation:ln-lieb-hops .35s ease-out}',
'@keyframes ln-lieb-hops{0%{transform:scale(1)}40%{transform:scale(1.16)}100%{transform:scale(1)}}',
'.ln-pfeil-schatz b{background:radial-gradient(circle at 35% 30%,#fff3b0,#f0a400);box-shadow:0 0 0 3px #fff,0 0 18px 4px rgba(255,214,60,.8);animation:ln-hops 1s ease-in-out infinite}',
'.ln-pfeil-schatz i{border-bottom-color:#fff}',
'.ln-name.ln-truhe-tag{background:linear-gradient(180deg,#fff3b0,#f0a400);color:#4a2a00;text-shadow:none;animation:ln-schild-hops 1s ease-in-out infinite}',
'.ln-pfeil-mini b{background:radial-gradient(circle at 35% 30%,#d8ffd9,#2fb24a);box-shadow:0 0 0 3px #fff,0 0 16px 3px rgba(80,220,110,.75)}',
'.ln-pfeil-mini i{border-bottom-color:#7ee08a}',
'.ln-name.ln-mini-tag{background:linear-gradient(180deg,#b9f5c0,#2fb24a);color:#08310f;text-shadow:none;animation:ln-schild-hops 1.2s ease-in-out infinite}',
'.ln-name.ln-turm-tag{background:linear-gradient(180deg,#e2e8f0,#94a3b8);color:#1e293b;text-shadow:none}',
'.ln-name.ln-turm-tag.ln-jetzt{background:linear-gradient(180deg,#fff3b0,#ffc928);color:#4a2c00;animation:ln-schild-hops 1.2s ease-in-out infinite}',
'.ln-name.ln-erst-tag{background:linear-gradient(180deg,#ffffff,#d9f1ff);color:#0b3a66;text-shadow:none;font-weight:800;font-size:17px;padding:4px 12px;box-shadow:0 3px 0 rgba(0,0,0,.25);animation:ln-schild-hops .9s ease-in-out infinite}',
'.ln-groesster{display:flex;align-items:center;justify-content:center;gap:10px;margin:2px 0}',
'.ln-groesster .ln-st-bild{width:52px;height:52px;border-radius:14px;background:linear-gradient(170deg,#fffdf4,#f1e9ff);box-shadow:inset 0 0 0 2px #fff,0 2px 0 rgba(0,0,0,.25);animation:ln-stick .5s .4s both}',
'.ln-groesster span{display:flex;flex-direction:column;text-align:left;line-height:1.15}',
'.ln-groesster small{font-size:13px;opacity:.85}',
'.ln-groesster b{' + F + 'font-size:19px;color:#ffe9a8}',
'.ln-sternleiter{display:flex;flex-direction:column;gap:6px}',
'.ln-name{position:absolute;z-index:8;pointer-events:none;transform:translate(-50%,-100%);padding:2px 9px;border-radius:99px;font-size:15px;white-space:nowrap;background:rgba(20,10,52,.62);text-shadow:0 1px 2px #000}',
'.ln-name.ln-du{background:#ffd54a;color:#3a2500;text-shadow:none}',
'.ln-rang{position:absolute;right:max(10px,env(safe-area-inset-right));top:calc(max(8px,env(safe-area-inset-top)) + 84px);z-index:10;pointer-events:none;display:flex;flex-direction:column;gap:3px;font-size:15px}',
'.ln-rang div{padding:3px 10px;border-radius:99px;background:rgba(20,10,52,.58);text-align:right}',
'.ln-rang div.ln-du{background:#ffd54a;color:#3a2500}',
'.ln-stick{position:absolute;z-index:9;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;border:3px solid rgba(255,255,255,.35);background:rgba(255,255,255,.06);pointer-events:none;display:none}',
'.ln-stick i{position:absolute;left:50%;top:50%;width:50px;height:50px;margin:-25px 0 0 -25px;border-radius:50%;background:rgba(255,255,255,.55);box-shadow:0 2px 8px rgba(0,0,0,.35)}',
'.ln-tipp{position:absolute;left:50%;bottom:max(22px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:10;pointer-events:none;padding:10px 16px;border-radius:16px;background:rgba(20,10,52,.72);font-size:18px;text-align:center;max-width:92%;transition:opacity .5s}',
'.ln-laden{position:absolute;inset:0;z-index:30;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:rgba(20,10,52,.9);' + F + 'font-size:22px;text-shadow:0 2px 0 #2b1260}',
'.ln-laden .ln-maskottchen{margin:40px 0 4px;animation:ln-wackel .9s ease-in-out infinite alternate}',
'@keyframes ln-wackel{to{transform:scale(1.1)}}',
/* Schrift fürs Spiel auch in den Anzeigen */
'.ln-info,.ln-zeit,.ln-meldung,.ln-serie,.ln-plus,.ln-name,.ln-rang,.ln-buffs span,.ln-tipp,.ln-zahlen b,.ln-toast{' + F + '}',

/* Ende + Pause */
'.ln-ende{display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center}',
'.ln-ende-titel{display:flex;flex-direction:column;align-items:center;gap:2px}',
'.ln-ende-titel .ln-gross{font-size:54px;line-height:1;filter:drop-shadow(0 4px 0 rgba(0,0,0,.3))}',
'.ln-ende-titel .ln-tt{font-size:clamp(32px,9.5vw,44px)}',
'.ln-ende .ln-unter{margin:0;font-weight:700;opacity:.92}',
'.ln-sterne{display:flex;gap:10px;font-size:62px;line-height:1}',
'.ln-sterne span{filter:grayscale(1) brightness(.45);transform:scale(.6);transition:transform .35s cubic-bezier(.3,1.8,.5,1),filter .3s}',
'.ln-sterne span.ln-an{filter:drop-shadow(0 0 14px rgba(255,214,64,.8));transform:scale(1)}',
'.ln-sterne span:nth-child(2){margin-top:-14px}',
'.ln-zahlen{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;width:100%}',
'.ln-zahlen div{border-radius:16px;padding:10px 6px;background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 2px rgba(255,255,255,.08);font-size:14px;font-weight:700}',
'.ln-zahlen b{display:block;font-size:26px;color:#ffe04a;text-shadow:0 2px 0 rgba(0,0,0,.35)}',
'.ln-beute{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}',
'.ln-beute span{padding:5px 11px;border-radius:99px;background:rgba(255,255,255,.13);font-weight:700}',
'.ln-knoepfe{display:flex;flex-direction:column;gap:12px;width:100%;margin-top:4px}',
/* Ende-Seite kompakt: alles auf einen Blick, Knöpfe fest unten */
'.ln-karte.ln-ende{gap:8px;padding:12px 14px}',
'.ln-ende-seite .ln-mitfuss>.ln-ende{margin-top:auto}',
'.ln-ende-links,.ln-ende-rechts{display:contents}',     /* hochkant: einfach untereinander */     /* übrige Höhe teilt sich oben + unten: Karte steht mittig */
'.ln-ende .ln-ende-titel{flex-direction:row;justify-content:center;gap:8px}',
'.ln-ende .ln-ende-titel .ln-gross{font-size:38px}',
'.ln-ende .ln-ende-titel .ln-tt{font-size:clamp(28px,8.4vw,40px)}',
'.ln-ende .ln-unter{font-size:14.5px}',
'.ln-ende .ln-sterne{font-size:46px}',
'.ln-ende .ln-sterne span:nth-child(2){margin-top:-10px}',
'.ln-ende .ln-schatz-summe{font-size:38px}',
'.ln-ende-boss{margin:0;color:#ffd54a;font-weight:800;font-size:15px;line-height:1.3}',
'.ln-ende .ln-groesster .ln-st-bild{width:42px;height:42px}',
'.ln-ende .ln-groesster b{font-size:17px}',
'.ln-extras{display:flex;flex-wrap:wrap;justify-content:center;gap:5px}',
'.ln-extras span{padding:3px 10px;border-radius:99px;background:rgba(255,214,64,.16);box-shadow:inset 0 0 0 1.5px rgba(255,214,64,.45);color:#ffe9a8;font-size:13px;font-weight:800}',
'.ln-ende .ln-zahlen{grid-template-columns:repeat(4,1fr);gap:6px}',
'.ln-ende .ln-zahlen div{padding:7px 2px;border-radius:13px;font-size:11.5px;line-height:1.2}',
'.ln-ende .ln-zahlen b{font-size:19px}',
'.ln-ende .ln-beute{gap:4px}',
'.ln-ende .ln-beute span{padding:3px 9px;font-size:13px}',
'.ln-ende .ln-ende-sticker{margin:0;flex-wrap:nowrap;overflow:hidden;justify-content:flex-start;max-width:100%}',
'.ln-ende .ln-ende-sticker>:first-child{margin-left:auto;flex:none;white-space:nowrap}.ln-ende .ln-ende-sticker>:last-child{margin-right:auto}.ln-ende .ln-ende-sticker .ln-st-bild{flex:none}',
'.ln-ende .ln-ende-sticker .ln-st-bild{width:38px;height:38px;border-radius:10px}',
'.ln-neu-abz{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:5px;padding:7px 10px;border-radius:16px;background:linear-gradient(180deg,rgba(255,214,64,.28),rgba(255,160,20,.18));box-shadow:inset 0 0 0 2px rgba(255,214,64,.6)}',
'.ln-neu-abz b{' + F + 'font-size:17px;font-weight:400;color:#ffe04a}',
'.ln-neu-abz span{padding:2px 9px;border-radius:99px;background:rgba(255,255,255,.14);font-weight:800;font-size:13.5px}',
/* kleine Handys (wenig Höhe): alles noch etwas enger, damit es ohne Scrollen auf einen Bildschirm passt
   (steht bewusst HINTER den normalen Regeln, sonst würden die es wieder überschreiben) */
'@media (max-height:740px),(max-width:400px){.ln-spalte.ln-mitfuss{gap:8px}.ln-info-raster{gap:8px}.ln-mitfuss .ln-kopf{min-height:52px;padding-bottom:6px}' +
  '.ln-info-kopf.ln-quer{padding:9px 12px;gap:12px}.ln-info-kopf.ln-quer .ln-kreis{width:58px;height:58px;font-size:31px}.ln-info-text{gap:4px}' +
  '.ln-karte.ln-eng{padding:8px 12px}.ln-eng .ln-regel{margin:1px 0}.ln-eng .ln-regel .ln-sym{width:28px;height:28px;font-size:16px;border-radius:9px}.ln-eng .ln-regel span:last-child{font-size:13.5px;line-height:1.25}' +
  '.ln-lieb-karte small,.ln-lieb-karte br{display:none}.ln-sogehts h3{font-size:16px;margin-bottom:5px}.ln-regeln-raster{gap:5px}.ln-mini{padding:5px 7px;font-size:12.5px;gap:6px}.ln-mini .ln-sym{font-size:19px}' +
  '.ln-fuss{padding-top:12px;gap:7px}.ln-fuss .ln-spielen{min-height:58px}.ln-knopf.ln-fuss-klein{min-height:48px}' +
  '.ln-karte.ln-ende{gap:6px;padding:10px 12px}.ln-ende .ln-sterne{font-size:38px}.ln-ende .ln-ende-titel .ln-gross{font-size:32px}.ln-ende .ln-zahlen div{padding:5px 2px}.ln-ende .ln-zahlen b{font-size:17px}' +
  '.ln-ende .ln-ende-boss{font-size:13.5px}.ln-ende .ln-neu-abz{padding:5px 8px}.ln-ende .ln-neu-abz b{font-size:15px}.ln-ende .ln-neu-abz span{font-size:12.5px}' +
  '.ln-ende .ln-ende-sticker .ln-st-bild{width:32px;height:32px}.ln-ende .ln-groesster .ln-st-bild{width:36px;height:36px}.ln-ende .ln-extras span,.ln-ende .ln-beute span{font-size:12px;padding:2px 8px}}',
/* Handy quer: Info + Ende zweispaltig, damit alles über den festen Knopf passt */
'@media (max-height:460px) and (min-width:600px){' +
  '.ln-karte.ln-ende{display:grid;grid-template-columns:1fr 1.4fr;align-items:center;column-gap:16px;padding:10px 14px}' +
  '.ln-ende-links,.ln-ende-rechts{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0}' +
  '.ln-info-raster{grid-auto-flow:row dense}.ln-info-raster>.ln-sternleiter{grid-column:2;grid-row:span 2}' +
  '.ln-sogehts h3{display:none}.ln-mini{font-size:12px}.ln-info-kopf.ln-quer{padding:8px 12px}.ln-info-kopf.ln-quer .ln-kreis{width:50px;height:50px;font-size:27px}' +
  '.ln-info-kopf.ln-quer .ln-info-text{flex-direction:row;flex-wrap:wrap;align-items:center;gap:5px 8px}.ln-info-kopf.ln-quer .ln-info-text>.ln-tt{flex-basis:100%}.ln-rekord .ln-hinweis{display:none}' +
  '.ln-mitfuss .ln-kopf .ln-klein{min-height:40px;padding-top:5px;padding-bottom:5px}}',
'.ln-pause-titel{text-align:center;display:flex;flex-direction:column;align-items:center;gap:6px}',
'.ln-pause-titel .ln-tt{font-size:48px}',
'.ln-toast{position:absolute;left:50%;bottom:max(20px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:40;padding:12px 18px;border-radius:18px;background:linear-gradient(180deg,#4a36a8,#2e1f7a);box-shadow:0 5px 0 #1b1150,0 10px 24px rgba(0,0,0,.45);font-size:18px;max-width:92%;text-align:center;animation:ln-ein .25s ease-out}',
'@keyframes ln-ein{from{opacity:0;transform:translate(-50%,20px)}}',
/* Überraschungen: Mini-Aufgabe unten links, Geschenk-Glücksrad, Zeit-Stopp, Helferlein */
'.ln-aufgabe{position:absolute;left:max(10px,env(safe-area-inset-left));bottom:max(14px,env(safe-area-inset-bottom));z-index:10;pointer-events:none;display:flex;align-items:center;gap:9px;padding:7px 12px 7px 8px;border-radius:18px;background:linear-gradient(180deg,rgba(74,54,168,.88),rgba(38,22,96,.88));box-shadow:0 4px 0 rgba(20,10,52,.7),0 8px 18px rgba(0,0,0,.3);max-width:min(300px,calc(100% - 20px));animation:ln-auf-ein .45s cubic-bezier(.3,1.6,.5,1)}',
'.ln-aufgabe .ln-a-sym{font-size:30px;line-height:1;filter:drop-shadow(0 2px 0 rgba(0,0,0,.3))}',
'.ln-a-text{display:flex;flex-direction:column;gap:2px;min-width:0}',
'.ln-a-text b{' + F + 'font-size:17px;line-height:1.05;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.ln-a-text small{font-size:12px;font-weight:800;opacity:.85;white-space:nowrap}',
'.ln-a-balken{display:block;height:7px;border-radius:9px;background:rgba(0,0,0,.35);overflow:hidden;margin-top:2px}',
'.ln-a-balken i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#ffd23f,#ff8a1c);transition:width .25s}',
'.ln-a-zahl{' + F + 'font-size:22px;color:#ffe04a;text-shadow:0 2px 0 rgba(0,0,0,.35)}',
'.ln-aufgabe.ln-fertig{background:linear-gradient(180deg,#22c55e,#15803d);animation:ln-hopp2 .35s ease-out}',
'@keyframes ln-hopp2{from{transform:scale(1.25)}to{transform:scale(1)}}',
'@keyframes ln-slot-stop{from{transform:translate(-50%,-50%) scale(1.25)}to{transform:translate(-50%,-50%) scale(1)}}',
'.ln-aufgabe.ln-fertig b{' + F + 'font-size:19px}',
'@keyframes ln-auf-ein{from{opacity:0;transform:translateX(-30px) scale(.8)}}',
'.ln-slot{position:absolute;left:50%;top:28%;transform:translate(-50%,-50%);z-index:13;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:2px;padding:12px 22px 14px;border-radius:24px;background:linear-gradient(180deg,#ff7ac4,#c2185b);box-shadow:0 6px 0 #7a0f3d,0 14px 30px rgba(0,0,0,.4);animation:ln-auf-pop .3s cubic-bezier(.3,1.8,.5,1)}',
'.ln-slot small{' + F + 'font-size:18px;white-space:nowrap;text-shadow:0 2px 0 rgba(0,0,0,.3)}',
'.ln-slot b{display:block;font-size:64px;line-height:1.05;font-weight:400;filter:drop-shadow(0 3px 0 rgba(0,0,0,.25))}',
'.ln-slot.ln-stop{animation:ln-slot-stop .35s ease-out}.ln-slot.ln-stop b{transform:scale(1.15)}',
'@keyframes ln-auf-pop{from{opacity:0;transform:translate(-50%,-50%) scale(.4)}}',
'.ln-zeit.ln-eis{background:linear-gradient(180deg,#7dd3fc,#0284c7);box-shadow:0 0 18px rgba(125,211,252,.8)}',
'.ln-name.ln-helfer{background:#7dd3fc;color:#05324d;text-shadow:none}',
'.ln-buffs span{animation:ln-auf-pop2 .3s ease-out}@keyframes ln-auf-pop2{from{transform:scale(.6)}}',
/* Konfetti beim Sieg (fällt einmal, dann weg) */
'.ln-konfetti{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:25}',
'.ln-ballons{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:24}',
'.ln-ballons i{position:absolute;bottom:-100px;border-radius:50% 50% 47% 47%/56% 56% 44% 44%;background:radial-gradient(circle at 32% 27%,rgba(255,255,255,.8) 0 11%,rgba(255,255,255,0) 12%),var(--f);box-shadow:inset -6px -8px 0 rgba(0,0,0,.13);animation:ln-ballon var(--d,5s) cubic-bezier(.4,.1,.7,1) forwards;opacity:.95}',
'.ln-ballons i::after{content:"";position:absolute;left:50%;bottom:-5px;margin-left:-4px;border-left:4px solid transparent;border-right:4px solid transparent;border-bottom:6px solid var(--f)}',
'.ln-ballons i::before{content:"";position:absolute;left:50%;top:100%;margin-top:4px;width:1.5px;height:42px;background:rgba(255,255,255,.75)}',
'@keyframes ln-ballon{0%{transform:translate(0,0) rotate(-4deg)}30%{transform:translate(calc(var(--dx) * .5),-40vh) rotate(5deg)}60%{transform:translate(calc(var(--dx) * -.3),-80vh) rotate(-5deg)}100%{transform:translate(var(--dx),-135vh) rotate(4deg)}}',
'.ln-konfetti i{position:absolute;top:-20px;width:10px;height:16px;border-radius:3px;animation:ln-konf 2.8s cubic-bezier(.3,.4,.6,1) forwards}',
'@keyframes ln-konf{0%{transform:translate(0,0) rotate(0)}100%{transform:translate(var(--dx),110vh) rotate(var(--rot));opacity:.9}}',

/* niedrige Bildschirme (Handy quer): Startseite zweispaltig */
'@media (max-height:460px){.ln-sterne{font-size:44px}.ln-zeit{font-size:20px;padding:8px 10px;min-width:72px}.ln-hud .ln-knopf{min-height:44px}.ln-buffs{top:62px}.ln-rang{top:62px}.ln-serie{top:92px}.ln-meldung{font-size:26px}' +
  '.ln-aufgabe{padding:5px 10px 5px 6px;gap:7px}.ln-aufgabe .ln-a-sym{font-size:24px}.ln-a-text b{font-size:15px}.ln-slot b{font-size:48px}' +
  '.ln-maskottchen{width:110px;height:40px;margin:22px 0 4px}.ln-auge{top:8px;width:17px;height:15px}.ln-auge.ln-li{left:31px}.ln-auge.ln-re{right:31px}.ln-auge::after{width:8px;height:8px;left:5px;top:4px}.ln-mund{top:24px;width:24px;margin-left:-12px}.ln-fallt span{font-size:26px}' +
  '.ln-ende-titel .ln-gross{font-size:40px}.ln-kopf{min-height:54px}}',
'@media (max-height:460px) and (min-width:600px){' +
  '.ln-startspalte{max-width:none;display:grid;grid-template-columns:1fr 1.25fr;grid-template-rows:auto 1fr;column-gap:18px;row-gap:6px;align-items:center}' +
  '.ln-oberleiste{grid-column:1 / -1}.ln-start-mitte{display:none}.ln-start-oben{grid-column:1}.ln-start-unten{grid-column:2;gap:9px}' +
  '.ln-rad-knopf{right:auto;left:2px;top:52px}.ln-rad-knopf span{width:48px;height:48px;font-size:26px}' +
  '.ln-logo .ln-tt1{font-size:min(9vw,15vh,64px)}.ln-logo .ln-tt2{font-size:min(5.4vw,9vh,38px)}.ln-unterzeile{font-size:13px}' +
  '.ln-seite.ln-start{background:linear-gradient(90deg,rgba(20,10,52,.75) 0%,rgba(20,10,52,.35) 45%,rgba(20,10,52,.8) 60%,rgba(20,10,52,.88) 100%)}' +
  '.ln-spielen{min-height:60px;font-size:26px}.ln-spielen small{font-size:13px}.ln-spielen .ln-welt{font-size:28px}' +
  '.ln-modi{grid-template-columns:repeat(2,1fr);gap:8px}.ln-modus{flex-direction:row;justify-content:flex-start;text-align:left;min-height:58px;padding:6px 10px;gap:8px;font-size:16px}.ln-modus .ln-sym{width:38px;height:38px;font-size:22px}' +
  '.ln-dock{padding:7px 4px 6px}.ln-dockk .ln-sym{width:42px;height:42px;font-size:23px;border-radius:14px}.ln-dockk{font-size:13px;gap:3px}}',
'@media (max-width:460px){.ln-hud .ln-knopf span.ln-wort{display:none}.ln-hud .ln-knopf{padding:6px 14px;font-size:20px}.ln-info{font-size:15px;gap:6px}}',
'@media (max-width:380px){.ln-knopf{font-size:18px;padding:10px 14px}.ln-zeit{font-size:20px;min-width:70px}.ln-hud .ln-knopf span.ln-wort{display:none}' +
  '.ln-modus{font-size:16.5px;min-height:100px}.ln-modus small{font-size:11.5px}.ln-dockk{font-size:12px}.ln-dock{gap:2px;padding-left:2px;padding-right:2px}.ln-dockk .ln-sym{width:48px;height:48px}.ln-spielen{font-size:28px}}'
].join('\n');

L.stilEinbauen = function () {
  if (document.getElementById('ln-stil')) return;
  var s = document.createElement('style'); s.id = 'ln-stil'; s.textContent = CSS;
  document.head.appendChild(s);
};

/* kleiner Helfer zum Bauen von Elementen */
L.h = function (tag, attr) {
  var el = document.createElement(tag), k;
  if (attr) for (k in attr) {
    var v = attr[k]; if (v == null) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') { for (var s in v) el.style.setProperty(s, v[s]); }
    else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v);
  }
  for (var i = 2; i < arguments.length; i++) {
    var c = arguments[i]; if (c == null || c === false) continue;
    if (Array.isArray(c)) c.forEach(function (x) { if (x != null && x !== false) el.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); });
    else el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
  return el;
};
/* großer Knopf mit Symbol + Wort */
L.knopf = function (sym, wort, fn, klasse, titel) {
  var b = L.h('button', { class: 'ln-knopf' + (klasse ? ' ' + klasse : ''), type: 'button', title: titel || null },
    sym ? L.h('span', { class: 'ln-sym', text: sym }) : null, wort ? L.h('span', { class: 'ln-wort', text: wort }) : null);
  b.addEventListener('click', function (e) { e.stopPropagation(); if (L.Klang) L.Klang.klick(); fn && fn(e); });
  return b;
};
/* Titel-Schriftzug mit Kontur + Farbverlauf (ohne Emojis darin – die gehen extra) */
L.titel = function (text, farbe, klasse) {
  return L.h('span', { class: 'ln-tt' + (farbe ? ' ln-' + farbe : '') + (klasse ? ' ' + klasse : '') }, L.h('b', { text: text, 'aria-hidden': 'true' }), L.h('i', { text: text }));
};
/* das Maskottchen: schwarzes Loch mit Augen, in das Sachen hineinfallen */
L.maskottchen = function () {
  var dinge = ['🍎', '🍩', '🚗', '🌳', '🏠'];
  return L.h('div', { class: 'ln-maskottchen', 'aria-hidden': 'true' },
    L.h('div', { class: 'ln-ml' }), L.h('i', { class: 'ln-auge ln-li' }), L.h('i', { class: 'ln-auge ln-re' }), L.h('i', { class: 'ln-mund' }),
    L.h('div', { class: 'ln-fallt' }, dinge.map(function (d, i) { return L.h('span', { text: d, style: { '--i': i } }); })));
};
L.zahl = function (n) { n = Math.round(n); return n.toLocaleString('es-ES'); };
L.meter = function (r) { var m = r * 2; return (m < 10 ? m.toFixed(1).replace('.', ',') : Math.round(m)) + ' m'; };
})();
/* 🕳️ Loch Nimmersatt – Teil 6: Geräusche + Musik (alles selbst erzeugt, keine Dateien) */
(function () {
'use strict';
var L = window.LochTeile;
var K = L.Klang = { an: true, musikAn: true, ctx: null, master: null, musikGain: null, _letzt: 0, _musik: null };

K.wecken = function () {
  if (K.ctx) { if (K.ctx.state === 'suspended') K.ctx.resume(); return; }
  var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try {
    K.ctx = new AC();
    var komp = K.ctx.createDynamicsCompressor(); komp.threshold.value = -14; komp.ratio.value = 4;
    K.master = K.ctx.createGain(); K.master.gain.value = 0.9; K.master.connect(komp); komp.connect(K.ctx.destination);
    K.musikGain = K.ctx.createGain(); K.musikGain.gain.value = 0.0; K.musikGain.connect(K.master);
    var len = K.ctx.sampleRate * 1, buf = K.ctx.createBuffer(1, len, K.ctx.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    K.rausch = buf;
  } catch (e) { K.ctx = null; }
};
function bereit() { return K.an && K.ctx && K.ctx.state === 'running'; }
function ton(typ, f0, f1, dauer, laut, start, ziel) {
  var c = K.ctx, t = c.currentTime + (start || 0), o = c.createOscillator(), g = c.createGain();
  o.type = typ; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dauer);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(laut, t + Math.min(0.02, dauer * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  o.connect(g); g.connect(ziel || K.master); o.start(t); o.stop(t + dauer + 0.05);
}
function rausch(dauer, laut, freq, start, q) {
  var c = K.ctx, t = c.currentTime + (start || 0), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = K.rausch; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(60, freq * 0.25), t + dauer); f.Q.value = q || 0.7;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(laut, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  s.connect(f); f.connect(g); g.connect(K.master); s.start(t); s.stop(t + dauer + 0.05);
}
/* „Blubb“ beim Schlucken – kleine Dinge hell, große tief. Je nach Stoff klingt es etwas anders (weich = blubb, Holz = tock,
   Metall = pling, Glas = kling, Stein = klonk). In einer Mampf-Serie wird daraus eine kleine Melodie: Ton für Ton die Leiter rauf und runter. */
var LEITER = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
K.tonart = 0;
K.schluck = function (anteil, laut, serie) {
  if (!bereit()) return;
  var jetzt = K.ctx.currentTime; if (jetzt - K._letzt < 0.04) return; K._letzt = jetzt;
  var f = 820 - Math.min(1, anteil) * 520 + (Math.random() - 0.5) * 90, melodie = serie >= 3;
  if (melodie) { var i = (serie - 3) % 18; i = i < 10 ? i : 18 - i; f = 392 * Math.pow(2, (K.tonart + LEITER[i]) / 12); }
  var art = K.klangArt;          // 🔊 eigener Schluck-Klang aus der Werkstatt (nur Geräusche, keine Stimme)
  if (art && art !== 'standard') {
    if (art === 'xylophon') { ton('triangle', f, 0, 0.32, 0.22); ton('sine', f * 4, 0, 0.1, 0.025); }
    else if (art === 'tropfen') { ton('sine', f * 0.7, f * 1.8, 0.09, 0.22); ton('sine', f * 1.5, f * 2.1, 0.05, 0.05, 0.06); }
    else if (art === 'mampf') { filterRausch(0, 0.07, 0.12, 'bandpass', 700 + f * 0.6, 1.4); ton('sine', f * 0.45, f * 0.3, 0.1, 0.17); }
    else if (art === 'glocke') { ton('sine', f * 2, 0, 0.55, 0.11); ton('sine', f * 5.52, 0, 0.22, 0.025); ton('sine', f * 2.01, 0, 0.5, 0.05, 0.005); }
    else if (art === 'laser') { ton('square', f * 1.7, f * 0.4, 0.17, 0.04); ton('sine', f * 1.7, f * 0.4, 0.17, 0.11); }
    else if (art === 'trommel') { ton('sine', 90 + f * 0.18, 50 + f * 0.08, 0.2, 0.32); filterRausch(0, 0.05, 0.05, 'bandpass', 2600, 0.8); }
    else ton('sine', f, f * 0.42, 0.14, 0.22);
    if (anteil > 0.35) rausch(0.12, 0.06, 1400);
    return;
  }
  if (laut === 'metall') { ton('sine', f, 0, 0.2, 0.14); ton('sine', f * 2.76, 0, 0.1, 0.025); }
  else if (laut === 'glas') { ton('sine', f * 2, 0, 0.26, 0.09); ton('sine', f * 5.4, 0, 0.09, 0.015); }
  else if (laut === 'holz') { ton('triangle', f, melodie ? 0 : f * 0.7, 0.09, 0.2); filterRausch(0, 0.035, 0.05, 'bandpass', 1900, 2); }
  else if (laut === 'stein') { ton('sine', f * 0.5, melodie ? 0 : f * 0.32, 0.16, 0.24); ton('triangle', f, 0, 0.05, 0.05); }
  else ton('sine', f, f * (melodie ? 0.82 : 0.42), 0.14, 0.22);
  if (anteil > 0.35) rausch(0.12, 0.06, 1400);
};
/* Sonder-Geräusche für ein paar Dinge (Kinder lieben das) */
K.pups = function () {           // Pupskissen: „Pffrrrt“ – flatterndes Brummen, das langsam ausgeht
  if (!bereit()) return;
  var c = K.ctx, t = c.currentTime, o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), am = c.createGain(), f = c.createBiquadFilter(), g = c.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(105, t); o.frequency.exponentialRampToValueAtTime(62, t + 0.75);
  lfo.type = 'square'; lfo.frequency.setValueAtTime(30, t); lfo.frequency.linearRampToValueAtTime(14, t + 0.75);
  lg.gain.value = 0.45; am.gain.value = 0.55; lfo.connect(lg); lg.connect(am.gain);
  f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(320, t + 0.75); f.Q.value = 4;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.03); g.gain.setValueAtTime(0.3, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
  o.connect(f); f.connect(am); am.connect(g); g.connect(K.master);
  o.start(t); lfo.start(t); o.stop(t + 0.85); lfo.stop(t + 0.85);
  filterRausch(0, 0.5, 0.025, 'lowpass', 450);
};
K.plopp = function () { if (!bereit()) return; filterRausch(0, 0.04, 0.05, 'highpass', 1600); ton('sine', 720, 150, 0.16, 0.12); };   // Luftballon: weiches „Blopp“ (kein Schreck-Knall)
K.scheppern = function () {      // Dosenwerfen: Blech-Scheppern, ein paar Dosen kullern
  if (!bereit()) return;
  filterRausch(0, 0.22, 0.05, 'bandpass', 3200, 3);
  [[1320, 0], [1760, 0.07], [1180, 0.15], [1500, 0.24]].forEach(function (n) { ton('sine', n[0], n[0] * 0.93, 0.16, 0.045, n[1]); ton('sine', n[0] * 2.7, 0, 0.06, 0.012, n[1]); });
};
K.poppen = function () {         // Popcorn: ein paar kleine „Pop“-Hüpfer
  if (!bereit()) return;
  for (var i = 0; i < 4; i++) { var s = i * 0.055 + Math.random() * 0.03; ton('sine', 820 + Math.random() * 600, 260, 0.045, 0.07, s); filterRausch(s, 0.02, 0.03, 'highpass', 2200); }
};
K.ratter = function () {         // Glücksrad: „rrrr-tack-tack … tack“, wird langsamer
  if (!bereit()) return;
  var t = 0; for (var i = 0; i < 9; i++) { ton('square', 1900, 0, 0.018, 0.022, t); ton('sine', 950, 0, 0.03, 0.03, t); t += 0.035 + i * 0.018; }
  ton('triangle', 1318, 0, 0.3, 0.06, t + 0.05);
};
K.orgel = function () {          // Karussell: kleine Drehorgel-Melodie (passend zur Tonart der Welt)
  if (!bereit()) return;
  var b = 392 * Math.pow(2, K.tonart / 12);
  [0, 4, 7, 12, 7, 4].forEach(function (st, i) { var f = b * Math.pow(2, st / 12); ton('triangle', f, 0, 0.17, 0.07, i * 0.11); ton('square', f * 2, 0, 0.12, 0.008, i * 0.11); });
};
K.bzzt = function () {           // Autoscooter: Funken an der Stange + kurzes Hup-Möp
  if (!bereit()) return;
  ton('sawtooth', 150, 110, 0.22, 0.035); filterRausch(0, 0.2, 0.03, 'bandpass', 3600, 4);
  ton('square', 466, 0, 0.11, 0.03, 0.2);
};
K.troet = function () { if (!bereit()) return; blech(349.2, 0, 0.1, 0.06); blech(349.2, 0.13, 0.5, 0.075); ton('square', 698.5, 0, 0.6, 0.012, 0.13); };   // Tröte: „Trö-ööt!“
K.hupe = function () { if (!bereit()) return; [0, 0.19].forEach(function (s) { ton('square', 415, 0, 0.13, 0.035, s); ton('square', 523, 0, 0.13, 0.03, s); }); };   // „Möp möp!“
K.tuut = function () { if (!bereit()) return; [[587, 0, 0.32], [740, 0, 0.32], [587, 0.4, 0.55], [740, 0.4, 0.55]].forEach(function (n) { ton('sine', n[0], 0, n[2], 0.07, n[1]); ton('triangle', n[0] * 2, 0, n[2], 0.012, n[1]); }); filterRausch(0, 0.95, 0.02, 'bandpass', 2600, 1); };   // Zug pfeift
K.rumms = function (staerke) {
  if (!bereit()) return;
  staerke = Math.min(1, staerke || 0.6);
  ton('sine', 150, 42, 0.55, 0.45 * staerke + 0.1);
  ton('triangle', 90, 30, 0.6, 0.2 * staerke);
  rausch(0.7, 0.18 * staerke + 0.05, 520);
};
/* 🏙️ Große Sause: ein Turm rutscht ins Loch – tiefes Grollen über die ganze Zeit, dazu je Stockwerk ein Knirschen mit Glas-Klirren */
K.grollen = function (sek, staerke) {
  if (!bereit()) return;
  staerke = Math.min(1, staerke || 0.7); sek = Math.max(0.8, sek || 2);
  var c = K.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), laut = 0.3 * staerke + 0.06;
  s.buffer = K.rausch; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(320, t); f.frequency.linearRampToValueAtTime(180, t + sek); f.Q.value = 0.9;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(laut, t + 0.2); g.gain.setValueAtTime(laut, t + sek * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + sek);
  s.connect(f); f.connect(g); g.connect(K.master); s.start(t); s.stop(t + sek + 0.05);
  ton('sine', 62, 36, sek, 0.2 * staerke + 0.05);
  ton('triangle', 47, 31, sek, 0.09 * staerke);
};
K.knirsch = function (staerke) {
  if (!bereit()) return;
  var jetzt = K.ctx.currentTime; if (jetzt - (K._kn || 0) < 0.075) return; K._kn = jetzt;
  staerke = Math.min(1, staerke || 0.7);
  filterRausch(0, 0.11, 0.05 + 0.06 * staerke, 'bandpass', 520 + Math.random() * 520, 1.4);
  ton('sine', 2300 + Math.random() * 1800, 0, 0.14, 0.02 + 0.015 * Math.random());
  if (Math.random() < 0.35) ton('sine', 3800 + Math.random() * 1500, 0, 0.09, 0.012, 0.03);
};
/* 🎳 Domino-Allee: jedes Ding der Reihe klingt einen Ton höher (Fünfton-Leiter, nach 5 Tönen eine Oktave höher) */
K.domino = function (i) {
  if (!bereit()) return;
  var skala = [523.3, 587.3, 659.3, 784, 880], f = skala[i % 5] * Math.pow(2, Math.min(2, Math.floor(i / 5)));
  ton('triangle', f, 0, 0.32, 0.13); ton('sine', f * 2, 0, 0.26, 0.05, 0.04); ton('sine', f * 1.5, 0, 0.3, 0.04, 0.09);
};
K.boing = function () { if (!bereit()) return; ton('sine', 260, 620, 0.16, 0.09); ton('sine', 300, 700, 0.14, 0.06, 0.2); };   // „das passt jetzt!“-Hüpfer
K.stufe = function () {
  if (!bereit()) return;
  [523.3, 659.3, 784, 1046.5].forEach(function (f, i) { ton('triangle', f, 0, 0.22, 0.16, i * 0.075); });
};
/* „Hicks!“ – zwei kleine Hüpfer nach oben, ein bisschen quietschig */
K.hicks = function () {
  if (!bereit()) return;
  ton('sine', 300, 760, 0.09, 0.2); rausch(0.05, 0.05, 2400);
  ton('sine', 340, 900, 0.1, 0.22, 0.17); rausch(0.05, 0.05, 2600, 0.17);
};
K.stern = function () { if (!bereit()) return; ton('sine', 1568, 0, 0.35, 0.18); ton('sine', 2093, 0, 0.45, 0.12, 0.08); };
K.extra = function () { if (!bereit()) return; ton('square', 440, 1760, 0.3, 0.06); ton('sine', 880, 2637, 0.35, 0.12, 0.05); };
K.fanfare = function () {      // Riesen-Ding verschlungen!
  if (!bereit()) return;
  K.rumms(1); K.trara(true); K.applaus(2.6);
};

/* ======== Jubel: Trompeten, Pauke, Becken, Trommelwirbel, Applaus, Feuerwerk ======== */
function blech(f, start, dauer, laut) {             // Trompete: zwei leicht verstimmte Sägezähne, Filter öffnet sich, etwas Vibrato
  var c = K.ctx, t = c.currentTime + start, g = c.createGain(), fl = c.createBiquadFilter();
  fl.type = 'lowpass'; fl.Q.value = 1.6;
  fl.frequency.setValueAtTime(f * 1.3, t); fl.frequency.linearRampToValueAtTime(f * 6.5, t + 0.07); fl.frequency.linearRampToValueAtTime(f * 4, t + Math.max(0.12, dauer));
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(laut, t + 0.035); g.gain.linearRampToValueAtTime(laut * 0.72, t + dauer); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer + 0.16);
  var vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = 5.6; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.012, t + Math.max(0.15, dauer)); vib.connect(vg);
  [-5, 6].forEach(function (ct) { var o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = ct; vg.connect(o.frequency); o.connect(fl); o.start(t); o.stop(t + dauer + 0.25); });
  vib.start(t); vib.stop(t + dauer + 0.25);
  fl.connect(g); g.connect(K.master);
}
function filterRausch(start, dauer, laut, typ, freq, q, loop) {
  var c = K.ctx, t = c.currentTime + start, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = K.rausch; s.loop = !!loop; f.type = typ; f.frequency.value = freq; f.Q.value = q || 0.7;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(laut, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  s.connect(f); f.connect(g); g.connect(K.master); s.start(t, Math.random() * 0.5); s.stop(t + dauer + 0.05);
}
function pauke(start, laut) { ton('sine', 120, 46, 0.8, laut, start); filterRausch(start, 0.22, laut * 0.4, 'lowpass', 380); }
function becken(start, laut) { filterRausch(start, 1.6, laut, 'highpass', 6500, 0.5, true); filterRausch(start, 0.5, laut * 0.7, 'bandpass', 9000, 0.8); }
function snare(start, laut) { filterRausch(start, 0.11, laut, 'bandpass', 2300, 0.6); ton('triangle', 190, 150, 0.06, laut * 0.6, start); }
K.trommelwirbel = function (sek) {
  if (!bereit()) return;
  var n = Math.round(sek * 30);
  for (var i = 0; i < n; i++) snare(i / 30 + (Math.random() - 0.5) * 0.008, 0.025 + 0.11 * Math.pow(i / n, 1.5));
  pauke(sek, 0.35); becken(sek, 0.09);
};
K.trara = function (gross) {           // „Ta-ta-ta-taaa!“ – bei großen Sachen mit zweitem Teil
  if (!bereit()) return;
  [[392, 0, 0.12], [392, 0.15, 0.12], [392, 0.3, 0.12], [523.3, 0.45, gross ? 0.55 : 0.75]].forEach(function (n) { blech(n[0], n[1], n[2], 0.085); });
  [261.6, 329.6, 392].forEach(function (f) { blech(f, 0.45, gross ? 0.55 : 0.75, 0.045); });
  pauke(0, 0.22); pauke(0.15, 0.18); pauke(0.3, 0.2); pauke(0.45, 0.42); becken(0.45, 0.1);
  [2093, 2637, 3136].forEach(function (f, i) { ton('sine', f, 0, 0.35, 0.035, 0.5 + i * 0.06); });
  if (!gross) return;
  [[523.3, 1.1, 0.12], [587.3, 1.25, 0.12], [659.3, 1.4, 0.12], [784, 1.55, 1.1]].forEach(function (n) { blech(n[0], n[1], n[2], 0.09); });
  [392, 523.3, 659.3].forEach(function (f) { blech(f, 1.55, 1.1, 0.045); });
  for (var i = 0; i < 6; i++) snare(1.1 + i * 0.075, 0.05 + i * 0.012);
  pauke(1.55, 0.5); becken(1.55, 0.14); pauke(2.3, 0.3);
  [2093, 2637, 3136, 4186].forEach(function (f, i) { ton('sine', f, 0, 0.4, 0.035, 1.6 + i * 0.07); });
};
var applausPuffer = {};
K.applaus = function (sek) {
  if (!bereit()) return;
  sek = Math.round((sek || 2) * 2) / 2;
  var c = K.ctx;
  if (!applausPuffer[sek]) {
    var sr = c.sampleRate, len = Math.round(sr * sek), buf = c.createBuffer(1, len, sr), d = buf.getChannelData(0), i;
    for (var k = 0, kn = Math.round(sek * 120); k < kn; k++) {      // viele einzelne Klatscher
      var t0 = Math.floor(Math.random() * (len - 3000)), a = 0.25 + Math.random() * 0.75, ab = sr * (0.002 + Math.random() * 0.003), n = Math.floor(ab * 5);
      for (i = 0; i < n; i++) d[t0 + i] += (Math.random() * 2 - 1) * a * Math.exp(-i / ab);
    }
    for (i = 0; i < len; i++) { var p = i / len; d[i] *= Math.min(1, p * 5) * Math.min(1, (1 - p) * 2.4) * 0.32; }
    applausPuffer[sek] = buf;
  }
  var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = applausPuffer[sek]; f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 0.35; g.gain.value = 0.75;
  s.connect(f); f.connect(g); g.connect(K.master); s.start();
  K.pfiff(0.5); if (sek >= 2.5) K.pfiff(1.3);
};
K.pfiff = function (start) { if (!bereit()) return; ton('sine', 1500, 2700, 0.22, 0.045, start); ton('sine', 2700, 1600, 0.32, 0.045, start + 0.25); };
K.rakete = function () { if (!bereit()) return; ton('sine', 520, 1700, 0.55, 0.022); filterRausch(0, 0.5, 0.02, 'highpass', 3500); };
K.knall = function () {
  if (!bereit()) return;
  rausch(1.0, 0.2, 1000); ton('sine', 95, 38, 0.55, 0.16);
  for (var i = 0; i < 9; i++) filterRausch(0.18 + Math.random() * 0.7, 0.03, 0.05 + Math.random() * 0.05, 'highpass', 4000 + Math.random() * 3000);
};
K.abzeichen = function () {      // helles Glockenspiel für neue Abzeichen
  if (!bereit()) return;
  [1046.5, 1318.5, 1568, 2093, 2637].forEach(function (f, i) { ton('sine', f, 0, 0.9, 0.08, i * 0.09); ton('triangle', f * 2, 0, 0.4, 0.02, i * 0.09); });
};
K.zauber = function () {         // Überraschung beginnt: Glitzer-Lauf nach oben
  if (!bereit()) return;
  [523.3, 659.3, 784, 1046.5, 1318.5, 1568, 2093].forEach(function (f, i) { ton('sine', f, 0, 0.25, 0.07, i * 0.045); ton('triangle', f * 1.5, 0, 0.18, 0.02, i * 0.045 + 0.02); });
  filterRausch(0, 0.6, 0.03, 'highpass', 7000);
};
K.geschenkTick = function () { if (!bereit()) return; ton('square', 820 + Math.random() * 380, 0, 0.04, 0.035); };
K.knistern = function (sek) {    // Feuer-Loch: knistern + leises Fauchen
  if (!bereit()) return;
  filterRausch(0, sek, 0.035, 'bandpass', 700, 0.5, true);
  for (var i = 0; i < sek * 9; i++) filterRausch(Math.random() * sek, 0.025, 0.04 + Math.random() * 0.06, 'highpass', 2500 + Math.random() * 3000);
};
K.muenze = function () { if (!bereit()) return; ton('square', 1976, 0, 0.07, 0.035); ton('sine', 2637, 0, 0.25, 0.07, 0.06); };
K.tick = function () { if (!bereit()) return; ton('square', 1250, 0, 0.05, 0.05); };
K.ende = function (gut) {
  if (!bereit()) return;
  var n = gut ? [[523.3, 0], [659.3, 0.12], [784, 0.24], [1046.5, 0.4]] : [[523.3, 0], [440, 0.18], [392, 0.36]];
  n.forEach(function (x) { ton('triangle', x[0], 0, 0.35, 0.15, x[1]); });
};
K.autsch = function () { if (!bereit()) return; ton('sawtooth', 500, 90, 0.6, 0.1); ton('sine', 300, 60, 0.6, 0.2); };
K.klick = function () { if (!K.an || !K.ctx) return; if (K.ctx.state !== 'running') return; ton('sine', 900, 600, 0.06, 0.08); };
K.sternPling = function (i) { if (!bereit()) return; ton('triangle', [784, 988, 1175][i] || 1175, 0, 0.4, 0.18); ton('sine', ([784, 988, 1175][i] || 1175) * 2, 0, 0.3, 0.06); };

/* ---- leise Musik: fröhliche Schleife, wechselt je Welt die Tonart ---- */
var MOLL = false;
K.musik = function (an, tonart) {
  if (an) K.tonart = tonart || 0;    // auch die Fress-Melodie spielt in der Tonart der Welt
  if (!K.ctx) return;
  if (!an || !K.musikAn || !K.an) { if (K._musik) { clearInterval(K._musik.iv); K._musik = null; } K.musikGain.gain.setTargetAtTime(0, K.ctx.currentTime, 0.3); return; }
  if (K._musik) { K._musik.basis = 220 * Math.pow(2, (tonart || 0) / 12); return; }
  K.musikGain.gain.setTargetAtTime(0.5, K.ctx.currentTime, 0.5);
  var m = K._musik = { basis: 220 * Math.pow(2, (tonart || 0) / 12), schritt: 0, naechste: K.ctx.currentTime + 0.1 };
  var achtel = 60 / 112 / 2;
  var akk = [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]];   // I – V – vi – IV
  var melo = [0, 2, 4, 7, 9, 12, 14, 16];
  m.iv = setInterval(function () {
    if (!K.ctx) return;
    while (m.naechste < K.ctx.currentTime + 0.25) {
      var s = m.schritt, takt = Math.floor(s / 8) % 4, a = akk[takt], t0 = m.naechste - K.ctx.currentTime;
      var b = m.basis;
      if (s % 8 === 0) a.forEach(function (st) { ton('triangle', b * Math.pow(2, st / 12), 0, achtel * 7.5, 0.025, t0, K.musikGain); });
      if (s % 4 === 0) ton('sine', b / 2 * Math.pow(2, a[0] / 12), 0, achtel * 1.8, 0.11, t0, K.musikGain);
      if (s % 4 === 2) ton('sine', b / 2 * Math.pow(2, a[2] / 12) / 2 * 2, 0, achtel * 1.2, 0.06, t0, K.musikGain);
      if ((s * 7919) % 5 < 3) { var st = melo[(s * 3 + takt * 2 + (s >> 3)) % melo.length]; ton('sine', b * 2 * Math.pow(2, st / 12), 0, achtel * 0.9, 0.035, t0, K.musikGain); }
      if (s % 2 === 1) { var c = K.ctx, tt = c.currentTime + t0, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); src.buffer = K.rausch; f.type = 'highpass'; f.frequency.value = 7000; g.gain.setValueAtTime(0.012, tt); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.05); src.connect(f); f.connect(g); g.connect(K.musikGain); src.start(tt); src.stop(tt + 0.06); }
      m.schritt++; m.naechste += achtel;
    }
  }, 90);
  void MOLL;
};
K.vibriere = function (ms) {
  if (!K.vib || !navigator.vibrate) return;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;   // erst nach dem ersten Tippen erlaubt
  try { navigator.vibrate(ms); } catch (e) { /* egal */ }
};
})();
/* 🕳️ Loch Nimmersatt – Teil 6b: Jubel – Feuerwerk + Konfetti.
   Läuft nur, solange etwas fliegt (danach wird nichts mehr gezeichnet → schont den Akku). */
(function () {
'use strict';
var L = window.LochTeile;
var FARBEN = ['#ff4d6d', '#ffd23f', '#4ade80', '#60a5fa', '#c084fc', '#ff8a1c', '#ffffff', '#2dd4bf', '#ff7cf5'];
var G = 430;          // Schwerkraft in Bildpunkten/s²
var fw = null;

function zufall(a, b) { return a + Math.random() * (b - a); }
function farbe() { return FARBEN[Math.floor(Math.random() * FARBEN.length)]; }

L.feuerwerk = function (wurzel, opt) {
  opt = opt || {};
  var anzahl = opt.raketen || 4, dauer = opt.dauer || 2;
  if (fw && !fw.cv.isConnected) { cancelAnimationFrame(fw.raf); fw = null; }
  if (!fw) {
    var cv = document.createElement('canvas'); cv.className = 'ln-feuerwerk';
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:26';
    wurzel.appendChild(cv);
    var r = cv.getBoundingClientRect(), dpr = Math.min(1.5, window.devicePixelRatio || 1);
    cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
    var x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    fw = { cv: cv, x: x, w: r.width, h: r.height, raketen: [], funken: [], plan: [], letzt: performance.now(), raf: 0 };
    fw.raf = requestAnimationFrame(schritt);
  }
  var jetzt = performance.now();
  for (var i = 0; i < anzahl; i++) fw.plan.push(jetzt + (i / anzahl) * dauer * 1000 + Math.random() * 220);
  fw.plan.sort(function (a, b) { return a - b; });
};

function starte() {
  var x = fw.w * zufall(0.14, 0.86), zielY = fw.h * zufall(0.1, 0.38), weg = fw.h + 10 - zielY;
  fw.raketen.push({ x: x, y: fw.h + 10, vx: zufall(-35, 35), vy: -Math.sqrt(2 * G * weg), farbe: farbe() });
  if (L.Klang) L.Klang.rakete();
}
function platzen(r) {
  var n = Math.round(zufall(70, 105)), art = Math.random(), f1 = farbe(), f2 = farbe(), v0 = zufall(150, 230) * Math.min(1.4, Math.max(0.7, fw.w / 420));
  for (var i = 0; i < n; i++) {
    var a = i / n * Math.PI * 2 + zufall(-0.05, 0.05);
    var v = art < 0.35 ? v0 * zufall(0.92, 1.0) : v0 * Math.sqrt(Math.random());   // Ring oder Kugel
    fw.funken.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, leben: zufall(1.0, 1.7), farbe: i % 3 ? f1 : f2, gross: zufall(1.6, 2.8), funkeln: Math.random() < 0.35 });
  }
  fw.funken.push({ x: r.x, y: r.y, vx: 0, vy: 0, t: 0, leben: 0.25, farbe: '#ffffff', gross: 26, blitz: true });
  if (L.Klang) L.Klang.knall();
}
function schritt(t) {
  if (!fw) return;
  var dt = Math.min(0.05, (t - fw.letzt) / 1000), x = fw.x, i, p; fw.letzt = t;
  while (fw.plan.length && fw.plan[0] <= t) { fw.plan.shift(); starte(); }
  x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, 0, fw.w, fw.h);
  x.globalCompositeOperation = 'lighter';
  for (i = fw.raketen.length - 1; i >= 0; i--) {
    p = fw.raketen[i]; p.vy += G * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    x.fillStyle = '#fff3c0'; x.beginPath(); x.arc(p.x, p.y, 2.6, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(255,190,90,.5)'; x.beginPath(); x.arc(p.x - p.vx * 0.02, p.y - p.vy * 0.02, 2, 0, Math.PI * 2); x.fill();
    if (p.vy >= -25) { platzen(p); fw.raketen.splice(i, 1); }
  }
  var reib = Math.pow(0.975, dt * 60);
  for (i = fw.funken.length - 1; i >= 0; i--) {
    p = fw.funken[i]; p.t += dt;
    if (p.t >= p.leben) { fw.funken.splice(i, 1); continue; }
    var rest = 1 - p.t / p.leben;
    if (p.blitz) { x.globalAlpha = rest; x.fillStyle = p.farbe; x.beginPath(); x.arc(p.x, p.y, p.gross * (1 + p.t * 3), 0, Math.PI * 2); x.fill(); x.globalAlpha = 1; continue; }
    p.vx *= reib; p.vy = p.vy * reib + G * 0.35 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.funkeln && Math.random() < 0.35) continue;
    x.globalAlpha = Math.min(1, rest * 1.4); x.fillStyle = p.farbe;
    x.beginPath(); x.arc(p.x, p.y, p.gross * (0.5 + rest * 0.6), 0, Math.PI * 2); x.fill();
  }
  x.globalAlpha = 1;
  if (!fw.plan.length && !fw.raketen.length && !fw.funken.length) { fw.cv.remove(); fw = null; return; }
  fw.raf = requestAnimationFrame(schritt);
}

/* Konfetti: fällt einmal von oben durchs Bild (nur CSS), danach weg */
L.konfetti = function (wurzel, n) {
  var box = document.createElement('div'); box.className = 'ln-konfetti';
  for (var i = 0; i < (n || 40); i++) {
    var s = document.createElement('i'), w = zufall(7, 12);
    s.style.left = zufall(2, 98) + '%'; s.style.background = farbe(); s.style.width = w + 'px'; s.style.height = (w * zufall(1.2, 1.8)) + 'px';
    s.style.animationDelay = zufall(0, 0.7) + 's'; s.style.animationDuration = zufall(2.2, 3.2) + 's';
    s.style.setProperty('--dx', zufall(-90, 90) + 'px'); s.style.setProperty('--rot', zufall(360, 1260) + 'deg');
    if (Math.random() < 0.3) s.style.borderRadius = '50%';
    box.appendChild(s);
  }
  wurzel.appendChild(box);
  setTimeout(function () { box.remove(); }, 4300);
};
/* 🎈 Luftballons steigen auf (leicht, nur CSS) */
L.ballons = function (wurzel, n) {
  if (!wurzel) return;
  var box = document.createElement('div'); box.className = 'ln-ballons';
  for (var i = 0; i < (n || 6); i++) {
    var b = document.createElement('i'), gr = zufall(0.8, 1.15);
    b.style.left = zufall(4, 90) + '%'; b.style.setProperty('--f', farbe()); b.style.setProperty('--dx', zufall(-60, 60) + 'px');
    b.style.setProperty('--d', zufall(4.2, 5.6) + 's'); b.style.animationDelay = zufall(0, 0.9) + 's'; b.style.width = (36 * gr) + 'px'; b.style.height = (44 * gr) + 'px';
    box.appendChild(b);
  }
  wurzel.appendChild(box);
  setTimeout(function () { box.remove(); }, 7000);
};
})();
/* 🕳️ Loch Nimmersatt – Teil 7: Computer-Löcher (fürs Duell und zum Testen als Autopilot) */
(function () {
'use strict';
var L = window.LochTeile;

L.NAMEN_KI = [
  { name: 'Gruñi', farbe: 0xff5252 }, { name: 'Miguita', farbe: 0x40c4ff }, { name: 'Ñami', farbe: 0x69f0ae },
  { name: 'Zampa', farbe: 0xffd740 }, { name: 'Tragaldabas', farbe: 0xe040fb }
];

/* KI(motor, loch, staerke 0..1, alleLoecher-Funktion) → .steuer(dt) liefert {x,z} in -1..1 */
function KI(motor, loch, staerke, loecher) {
  this.m = motor; this.l = loch; this.st = staerke == null ? 0.8 : staerke; this.loecher = loecher || function () { return []; };
  this.ziel = null; this.neuIn = 0; this.wander = { x: (Math.random() - 0.5), z: (Math.random() - 0.5) }; this.zappel = Math.random() * 10;
}
KI.prototype.steuer = function (dt) {
  var l = this.l, m = this.m, self = this;
  this.neuIn -= dt; this.zappel += dt;
  var r = l.rSicht, best = null, bestW = 0;
  var flucht = { x: 0, z: 0 }, jagd = null;
  // andere Löcher: weglaufen oder jagen (🏁 im Wettlauf nicht – da schluckt keiner den anderen)
  if (!this.friedlich) this.loecher().forEach(function (o) {
    if (o === l || !o.aktiv) return;
    var dx = o.x - l.x, dz = o.z - l.z, d = Math.hypot(dx, dz) || 0.01;
    if (o.rSicht > r * 1.12 && d < o.rSicht * 3 + 8) { var k = (o.rSicht * 3 + 8 - d) / (o.rSicht * 3 + 8); flucht.x -= dx / d * k * 2; flucht.z -= dz / d * k * 2; }
    else if (r > o.rSicht * 1.18 && d < r * 6 + 10 && self.st > 0.4) { var w = o.rSicht * o.rSicht * 6 / (d + 2); if (!jagd || w > jagd.w) jagd = { x: o.x, z: o.z, w: w }; }
  });
  // Futter suchen (nicht jedes Bild – das wäre zu teuer); beim alten Ziel bleiben, außer es gibt deutlich Besseres
  function wert(o) {
    var d = Math.hypot(o.x - l.x, o.z - l.z);
    return (Math.pow(o.flaeche, 0.6) + (o.extra ? r * 2 : 0)) / Math.pow(d + 1 + r, 1.2) * (self.vorliebe ? self.vorliebe(o) : 1);   // 🎯 Sammel-Jagd: gesuchte Sorte zuerst
  }
  // passt bequem hinein? (schmal genug UND nicht zu lang – lange Zäune liegen sonst quer über dem Loch)
  function passt(o) { return o.minBreite < 2 * r * 0.75 && o.groesse < 2 * r * 1.8; }
  this.zielSeit = (this.zielSeit || 0) + dt;
  // schon lange dicht dran und es fällt nicht hinein (z. B. über den Rand geschoben)? Dann eine Weile in Ruhe lassen
  if (this.ziel !== this.nahZiel) { this.nahZiel = this.ziel; this.nahSeit = 0; }
  if (this.ziel && Math.hypot(this.ziel.x - l.x, this.ziel.z - l.z) < r + this.ziel.rad + 2) this.nahSeit += dt;
  if (this.ziel && !this.ziel.boss && this.nahSeit > 8) {
    (this.meiden = this.meiden || {})[this.ziel.id] = this.zappel + 25; this.ziel = null; this.zielSeit = 0;
  }
  var altOk = this.ziel && (this.ziel.zustand === 0 || this.ziel.zustand === 1) && passt(this.ziel) && this.zielSeit < 4;
  if (this.neuIn <= 0 || !altOk) {
    this.neuIn = 0.5 + Math.random() * 0.3;
    // nichts in der Nähe? dann weiter umschauen
    var such = Math.max(14, r * 10) * (this.leer ? 2.5 : 1);
    m.suche(l.x, l.z, such, function (o) {
      if (o.zustand !== 0 || !passt(o)) return;
      if (self.meiden && self.meiden[o.id] > self.zappel) return;
      if (m.welt && (Math.abs(o.x) > m.welt.groesse[0] / 2 + r * 0.4 || Math.abs(o.z) > m.welt.groesse[1] / 2 + r * 0.4)) return;   // außer Reichweite
      var d = Math.hypot(o.x - l.x, o.z - l.z); if (d > such) return;
      // schwächere Löcher (und der „Kind“-Autopilot) wählen nicht immer das Beste
      var w = wert(o) * (self.st < 0.5 ? Math.pow(Math.random(), 2.5) : 1);
      if (w > bestW) { bestW = w; best = o; }
    });
    this.leer = !best;
    if (!altOk || (best && best !== this.ziel && bestW > wert(this.ziel) * 1.6)) { if (best !== this.ziel) this.zielSeit = 0; this.ziel = best; }
  }
  var zx, zz, sonder = this.sonderZiel ? this.sonderZiel() : null;     // z. B. 🎉 Sause: der nächste Turm passt → hin da!
  if (sonder) { zx = sonder.x - l.x; zz = sonder.z - l.z; }
  else if (jagd && (!this.ziel || jagd.w > 1.5)) { zx = jagd.x - l.x; zz = jagd.z - l.z; }
  else if (this.ziel) { zx = this.ziel.x - l.x; zz = this.ziel.z - l.z; }
  else {
    // nichts in Sicht: in Richtung Weltmitte / umherstreifen
    if (Math.random() < dt * 0.3) this.wander = { x: Math.random() - 0.5, z: Math.random() - 0.5 };
    zx = this.wander.x * 10 - l.x * 0.05; zz = this.wander.z * 10 - l.z * 0.05;
  }
  var zl = Math.hypot(zx, zz) || 1;
  var vx = zx / zl + flucht.x, vz = zz / zl + flucht.z;
  // etwas menschliches Zögern
  vx += Math.sin(this.zappel * 1.7) * (1 - this.st) * 0.5; vz += Math.cos(this.zappel * 1.3) * (1 - this.st) * 0.5;
  var vl = Math.hypot(vx, vz) || 1;
  var tempo = Math.min(1, vl) * (0.7 + 0.3 * this.st);
  // kurz vor dem Ziel langsamer, damit es nicht übers Futter schießt
  if (this.ziel && !jagd && zl < r * 0.6) tempo *= 0.5;
  return { x: vx / vl * tempo, z: vz / vl * tempo };
};
L.KI = KI;
})();
/* 🕳️ Loch Nimmersatt – Teil 8: eine Spielrunde (Steuerung, Wachsen, Anzeige, Extras, Duell) */
(function () {
'use strict';
var L = window.LochTeile, h = L.h;
var PI = Math.PI;

/* ---------- Sorten (für Beute-Liste, Statistik, Abzeichen) ---------- */
var SORTEN = {
  obst: { sym: '🍎', name: 'Frutas y verduras', keys: 'kirsche beere erdbeere traube apfel birne orange zitrone pfirsich kiwi banane ananas melone honigmelone kokosnuss karotte kohl kuerbis mais riesenmelone riesenkuerbis' },
  suess: { sym: '🍬', name: 'Dulces', keys: 'bonbon lolli gummibaer donut cupcake keks schokoriegel zuckerstange eistuete marshmallow makrone muffin kuchen zuckerwatte lollibaum eisturm schokobrunnen riesentorte' },
  fahrzeug: { sym: '🚗', name: 'Vehículos', keys: 'auto kleinwagen taxi lieferwagen bus lkw feuerwehr traktor maehdrescher anhaenger eiswagen boot roller fahrrad schubkarre' },
  haus: { sym: '🏠', name: 'Casas', keys: 'haus_rot haus_grau haus_braun reihenhaus laden kiosk gartenhaus strandhuette bauernhaus scheune huehnerstall lebkuchenhaus kirche schule feuerwache tankstelle buero buero_hoch hochhaus wolkenkratzer rundturm parkhaus rathaus stadion silo wasserturm leuchtturm fernsehturm' },
  baum: { sym: '🌳', name: 'Naturaleza', keys: 'baum obstbaum tanne palme busch hecke blume pilz stein muschel seestern heuballen' },
  spielzeug: { sym: '🧩', name: 'Juguetes', keys: 'baustein bauklotz buntstift murmel wuerfel kreisel buch puzzleteil kissen stuhl tisch spielkiste regal bett schrank stehlampe globus trommel roboter bauturm spielburg ball sitzsack spielzelt puppenhaus baellebad' },
  bau: { sym: '🏗️', name: 'Construcción', keys: 'ziegel palette ziegelstapel absperrung rohr kabeltrommel sandhaufen werkzeugkiste helm dixi bauwagen container rohbau kran leitkegel bagger radlader walze betonmischer riesenbagger' },
  weltall: { sym: '🚀', name: 'Espacio', keys: 'mondstein kristall frachtkiste tank satschuessel solarpanel rover rakete ufo landefaehre meteorit mondbasis sternwarte riesenrakete' },
  weihnacht: { sym: '🎄', name: 'Navidad', keys: 'plaetzchen lebkuchenherz christbaumkugel kerze paeckchen tasse schneehaufen schlitten schneemann christbaum marktstand karussell pyramide weihnachtsstern riesenbaum' },
  schatz: { sym: '💎', name: 'Tesoros', keys: 'muenze muenzstapel edelstein goldbarren barrenstapel pokal krone schatztruhe offenetruhe schatzhaufen vase saeule thron riesentruhe' },
  strand: { sym: '🏖️', name: 'Playa', keys: 'schirm klappstuhl eimer schaufel flipflop sandburg surfbrett strandkorb liege rettungsturm kuehlbox' },
  strasse: { sym: '🚦', name: 'Calle', keys: 'zaun bank laterne hydrant muelltonne briefkasten parkuhr ampel schild telefonzelle blumenkuebel werbetafel haltestelle brunnen denkmal' },
  hof: { sym: '🌾', name: 'Granja', keys: 'kartoffelsack milchkanne holzkiste fass heukiste windrad ziehbrunnen gieskanne' },
  picknick: { sym: '🧺', name: 'Pícnic', keys: 'blumentopf becher flasche teller korb picknicktisch' },
  spielplatz: { sym: '🛝', name: 'Parque infantil', keys: 'rutsche schaukel wippe federwippe sandkasten klettergeruest trampolin drehscheibe tischtennis spielhaus kreide foermchen frisbee bobbycar drachen riesenturm' },
  supermarkt: { sym: '🛒', name: 'Supermercado', keys: 'dose milchtuete brot kaese muesli eierkarton joghurt klopapier einkaufskorb einkaufswagen getraenkekiste aufsteller obststand kuehltruhe kasse regal_markt riesenwagen' },
  bahnhof: { sym: '🚂', name: 'Estación de tren', keys: 'brezel zeitung koffer gepaeckwagen fahrkartenautomat bahnhofsuhr signal prellbock gueterwagen kesselwagen holzwagen dampflok triebwagen stellwerk wasserturm bahnhofsgebaeude riesenlok' },
  rummel: { sym: '🎡', name: 'Feria', keys: 'popcorn liebesapfel luftballon windraedchen troete pupskissen autoscooter bande bimmelwagen bimmellok rummelbude zuckerbude losbude dosenwerfen gluecksradstand popcornwagen wohnwagen kettenkarussell rummeltor riesenrad' }
};
var SORTE_VON = {};
Object.keys(SORTEN).forEach(function (s) { SORTEN[s].keys.split(' ').forEach(function (k) { SORTE_VON[k] = s; }); });
L.SORTEN = SORTEN; L.sorteVon = function (k) { return SORTE_VON[k] || 'sonst'; };
/* weitere Sorten aus anderen Teilen (z. B. 🏙️ Turm-Stockwerke der Großen Sause) */
L.sorteNeu = function (id, def) { SORTEN[id] = def; def.keys.split(' ').forEach(function (k) { SORTE_VON[k] = id; }); };
var TONART = { obst: 0, strand: 2, dorf: 5, hof: -2, suess: 7, stadt: -5, zimmer: 4, baustelle: -3, weihnacht: 3, weltraum: -1, schatz: 6, spielplatz: 1, parade: -4, supermarkt: -6, bahnhof: -7, rummel: 5 };
var HOCH = { hochhaus: 1, wolkenkratzer: 1, rundturm: 1, buero_hoch: 1, fernsehturm: 1 };

/* Sterne: zwei fürs Wachsen (Balken bis zur Krone), der dritte fürs Verschlingen des Riesen-Dings */
L.STERNE = [0.35, 0.7];
L.EXTRAS = {
  x_stern: { sym: '⭐', text: '¡Estrella de la suerte!', klein: '+5 🪙' },
  x_uhr: { sym: '⏱️', text: '¡+15 segundos!', klein: 'Más tiempo' },
  x_magnet: { sym: '🧲', text: '¡Superimán!', klein: '10 segundos' },
  x_blitz: { sym: '⚡', text: '¡Turbo!', klein: '8 segundos' },
  x_geschenk: { sym: '🎁', text: '¡Sorpresa!', klein: '' },
  x_truhe: { sym: '💰', text: '¡Tesoro encontrado!', klein: '+20 monedas' }
};
/* Bonus-Ereignisse: kommen als Belohnung für Mini-Aufgaben oder stecken in Geschenken */
L.EREIGNISSE = {
  feuer: { sym: '🔥', name: '¡Agujero de fuego!', kurz: 'Agujero de fuego', klein: '¡Todo lo que está cerca cae dentro!', dauer: 10, farbe: '#ffb347' },
  mega: { sym: '🍄', name: '¡Megabocado!', kurz: 'Megabocado', klein: '¡Enorme por un rato!', dauer: 8, farbe: '#ff9aa8' },
  gold: { sym: '🪙', name: '¡Fiebre del oro!', kurz: 'Fiebre del oro', klein: '¡Cada bocado da monedas!', dauer: 10, farbe: '#ffe04a' },
  regen: { sym: '🌈', name: '¡Euforia arcoíris!', kurz: 'Arcoíris', klein: '¡Crece el doble de rápido!', dauer: 10, farbe: '#d8b4fe' },
  helfer: { sym: '🐣', name: '¡Ayudante!', kurz: 'Ayudante', klein: '¡Un miniagujero come contigo!', dauer: 15, farbe: '#7dd3fc' },
  stopp: { sym: '❄️', name: '¡Tiempo congelado!', kurz: 'Tiempo congelado', klein: '¡El reloj se detiene 10 segundos!', dauer: 10, farbe: '#b3ecff' },
  sterne: { sym: '🌠', name: '¡Lluvia de estrellas!', kurz: 'Lluvia de estrellas', klein: '¡Cada estrella da monedas!', dauer: 12, farbe: '#ffe680' },
  futter: { sym: '🍩', name: '¡Lluvia de golosinas!', kurz: 'Lluvia de golosinas', klein: '¡Bocados por todas partes!', dauer: 12, farbe: '#ffb3d9' },
  huepf: { sym: '💨', name: '¡Bocados saltarines!', kurz: 'Bocados saltarines', klein: 'Atrapa los bocados saltarines: ¡cada uno da 2 monedas!', dauer: 14, farbe: '#9ef0c4' }
};
/* 🌶️ Würze: ab Level 4 hat ungefähr jedes zweite Level (ab Level 15 jedes) eine Extra-Regel für die ganze Runde – damit es nie gleich wird */
L.WUERZEN = {
  magnet: { sym: '🧲', name: 'Agujero imán', text: '¡Tu agujero atrae cosas pequeñas desde lejos!' },
  mond: { sym: '🪶', name: 'Gravedad lunar', text: 'Todo es ligero como una pluma y flota despacito hacia el agujero.' },
  regen: { sym: '🌧️', name: 'Lluvia de bocados', text: '¡Caen golosinas del cielo una y otra vez, justo a tu alrededor!' },
  eis: { sym: '🧊', name: 'Hielo resbaladizo', text: 'Tu agujero se desliza: ¡muévete con anticipación!' },
  turbo: { sym: '⏩', name: 'Turbo', text: 'Hoy tu agujero es superrápido… ¡y los autos también!' },
  nacht: { sym: '🔦', name: 'Noche de linterna', text: '¡Oscuridad total! Solo hay luz alrededor de tu agujero.' }
};
/* Reihenfolge: Level 4, 6, 8 … 14 lernen jede Würze einmal kennen (sanft zuerst), ab Level 15 hat jedes Level eine –
   immer im 6er-Beutel gemischt, so kommt jede gleich oft und nie zweimal hintereinander dieselbe */
var WUERZ_REIHE = ['magnet', 'regen', 'turbo', 'mond', 'eis', 'nacht'];
var beutelMerk = [];
function beutel(b) {
  if (beutelMerk[b]) return beutelMerk[b];
  if (b === 0) return (beutelMerk[0] = WUERZ_REIHE.slice());
  var a = WUERZ_REIHE.slice(), z = L.zufall(b * 977 + 31);
  for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(z() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
  var vor = beutel(b - 1);
  if (a[0] === vor[vor.length - 1]) { var t2 = a[0]; a[0] = a[1]; a[1] = t2; }
  return (beutelMerk[b] = a);
}
function wuerzeNr(n) { return n < 4 ? -1 : n < 15 ? (n % 2 ? -1 : (n - 4) / 2) : 6 + (n - 15); }
L.wuerzeFuer = function (n, thema) {
  var k = wuerzeNr(n); if (k < 0) return null;
  var b = beutel(Math.floor(k / 6)), w = b[k % 6];
  thema = thema || L.THEMEN_REIHE[(n - 1) % L.THEMEN_REIHE.length];
  if (w === 'nacht' && (thema === 'weltraum' || thema === 'schatz')) {   // dort ist es ohnehin dunkel → eine andere, die nicht neben sich selbst steht
    var nb = [L.wuerzeFuer(n - 1, null), b[(k % 6) + 1]];
    w = WUERZ_REIHE.filter(function (x) { return x !== 'nacht' && nb.indexOf(x) < 0; })[0];
  }
  return w;
};
/* Was beim Happen-Regen herunterfällt (je Welt zwei, drei Sorten) */
var REGEN_TYPEN = { obst: 'apfel erdbeere birne', strand: 'muschel eimer seestern', zimmer: 'baustein bauklotz murmel', dorf: 'apfel kohl kuerbis', suess: 'donut cupcake bonbon',
  baustelle: 'helm leitkegel ziegel', hof: 'apfel kohl milchkanne', weihnacht: 'plaetzchen paeckchen christbaumkugel', weltraum: 'kristall mondstein meteorit',
  stadt: 'donut apfel ball', schatz: 'muenzstapel edelstein goldbarren', spielplatz: 'foermchen ball frisbee', parade: 'donut cupcake ball', supermarkt: 'apfel dose brot',
  bahnhof: 'brezel koffer zeitung', rummel: 'popcorn liebesapfel luftballon' };
/* Was beim Leckerli-Regen vom Himmel kommt – passend zur Welt */
var FUTTER = { obst: 'erdbeere', strand: 'muschel', zimmer: 'baustein', dorf: 'apfel', suess: 'donut', baustelle: 'helm', hof: 'apfel', weihnacht: 'plaetzchen', weltraum: 'kristall', stadt: 'donut', schatz: 'muenzstapel', spielplatz: 'foermchen', parade: 'donut', supermarkt: 'apfel', bahnhof: 'brezel', rummel: 'popcorn' };
/* Mini-Aufgaben: „Friss 10 Melonen“ – nur Sachen, die es in der Welt auch gibt */
var AUFG = [
  ['kirsche', '🍒', 'Cerezas'], ['beere', '🫐', 'Arándanos'], ['erdbeere', '🍓', 'Fresas'], ['traube', '🍇', 'Uvas'], ['apfel', '🍎', 'Manzanas'],
  ['birne', '🍐', 'Peras'], ['orange', '🍊', 'Naranjas'], ['zitrone', '🍋', 'Limones'], ['pfirsich', '🍑', 'Melocotones'], ['kiwi', '🥝', 'Kiwis'],
  ['banane', '🍌', 'Plátanos'], ['ananas', '🍍', 'Piñas'], ['melone', '🍉', 'Sandías'], ['kokosnuss', '🥥', 'Cocos'], ['karotte', '🥕', 'Zanahorias'],
  ['kohl', '🥬', 'Repollos'], ['kuerbis', '🎃', 'Calabazas'], ['mais', '🌽', 'Mazorcas'],
  ['bonbon', '🍬', 'Caramelos'], ['lolli', '🍭', 'Piruletas'], ['gummibaer', '🐻', 'Ositos de goma'], ['donut', '🍩', 'Donuts'], ['cupcake muffin', '🧁', 'Cupcakes'],
  ['keks', '🍪', 'Galletas'], ['schokoriegel', '🍫', 'Barras de chocolate'], ['eistuete', '🍦', 'Helados'], ['kuchen', '🍰', 'Pasteles'],
  ['auto kleinwagen', '🚗', 'Autos'], ['taxi', '🚕', 'Taxis'], ['bus', '🚌', 'Autobuses'], ['lkw lieferwagen', '🚚', 'Camionetas'], ['traktor', '🚜', 'Tractores'],
  ['boot', '⛵', 'Barcos'], ['fahrrad', '🚲', 'Bicicletas'],
  ['haus_rot haus_grau haus_braun reihenhaus', '🏠', 'Casas'], ['baum obstbaum', '🌳', 'Árboles'], ['tanne', '🌲', 'Abetos'], ['palme', '🌴', 'Palmeras'],
  ['busch hecke', '🌿', 'Arbustos'], ['blume', '🌼', 'Flores'], ['pilz', '🍄', 'Hongos'], ['stein', '🪨', 'Piedras'], ['muschel', '🐚', 'Conchas'],
  ['seestern', '⭐', 'Estrellas de mar'], ['heuballen', '🌾', 'Fardos de heno'], ['ball', '🏐', 'Pelotas'], ['eimer', '🪣', 'Baldes'],
  ['mondstein meteorit', '🪨', 'Rocas lunares'], ['kristall', '💎', 'Cristales'], ['rakete', '🚀', 'Cohetes'], ['ufo', '🛸', 'Ovnis'], ['satschuessel', '📡', 'Antenas parabólicas'],
  ['frachtkiste', '📦', 'Cajas'], ['rover', '🛞', 'Autos lunares'],
  ['baustein bauklotz', '🧱', 'Bloques'], ['buntstift', '✏️', 'Lápices de colores'], ['murmel', '🔮', 'Canicas'], ['wuerfel', '🎲', 'Dados'], ['buch', '📚', 'Libros'],
  ['puzzleteil', '🧩', 'Piezas de puzle'], ['roboter', '🤖', 'Robots'], ['kreisel', '🌀', 'Trompos'],
  ['ziegel ziegelstapel', '🧱', 'Ladrillos'], ['leitkegel absperrung', '🚧', 'Barreras'], ['helm', '⛑️', 'Cascos'], ['bagger radlader walze', '🏗️', 'Máquinas de obra'],
  ['werkzeugkiste', '🧰', 'Cajas de herramientas'], ['rohr', '🔩', 'Tubos'],
  ['plaetzchen lebkuchenherz', '🍪', 'Galletas navideñas'], ['christbaumkugel', '🔴', 'Bolas de Navidad'], ['kerze', '🕯️', 'Velas'], ['paeckchen', '🎁', 'Regalos'],
  ['schneemann', '⛄', 'Muñecos de nieve'], ['christbaum', '🎄', 'Árboles de Navidad'], ['tasse', '☕', 'Tazas'], ['schlitten', '🛷', 'Trineos'],
  ['edelstein', '💎', 'Gemas'], ['krone', '👑', 'Coronas'], ['pokal', '🏆', 'Trofeos'], ['goldbarren barrenstapel', '🧈', 'Lingotes de oro'],
  ['schatztruhe offenetruhe', '🧰', 'Cofres del tesoro'], ['vase', '🏺', 'Jarrones'],
  ['kreide', '🖍️', 'Tizas'], ['foermchen', '⭐', 'Moldes de arena'], ['frisbee', '🥏', 'Discos voladores'], ['bobbycar', '🚗', 'Carritos'], ['drachen', '🪁', 'Cometas'],
  ['dose', '🥫', 'Latas'], ['milchtuete', '🥛', 'Cartones de leche'], ['brot', '🍞', 'Panes'], ['kaese', '🧀', 'Quesos'], ['muesli', '🥣', 'Cajas de cereales'],
  ['eierkarton', '🥚', 'Cartones de huevos'], ['joghurt', '🍶', 'Yogures'], ['klopapier', '🧻', 'Paquetes de papel higiénico'], ['getraenkekiste', '🍾', 'Cajas de bebidas'],
  ['koffer', '🧳', 'Maletas'], ['brezel', '🥨', 'Pretzels'], ['zeitung', '🗞️', 'Periódicos'], ['signal', '🚦', 'Señales'], ['gueterwagen kesselwagen holzwagen', '🚃', 'Vagones de carga'],
  ['popcorn', '🍿', 'Bolsas de palomitas'], ['liebesapfel', '🍎', 'Manzanas de caramelo'], ['luftballon', '🎈', 'Globos'], ['windraedchen', '🎏', 'Molinillos'], ['troete', '🎺', 'Cornetas'],
  ['autoscooter', '🏎️', 'Autos chocones']
];

var MINI_SPEZIAL = { obst: 'ananas', strand: 'strandkorb', zimmer: 'sitzsack', dorf: 'brunnen', suess: 'eisturm', baustelle: 'bagger', hof: 'traktor', weihnacht: 'pyramide', weltraum: 'landefaehre', stadt: 'brunnen', spielplatz: 'trampolin', supermarkt: 'obststand', bahnhof: 'stellwerk', rummel: 'popcornwagen' };   // Karussell stand in der dichten Großstadt im Weg (Probe-Runden schlechter)
L.MINI_SPEZIAL = MINI_SPEZIAL;
/* Was darf fahren? 1 = normal, 'langsam', 'kreis' (schwebt im Kreis). Fahrräder/Roller/Boote bleiben stehen. */
var FAHRER = {
  strand: { eiswagen: 'langsam' }, parade: { eiswagen: 'langsam', karussell: 'drehen' }, spielplatz: { eiswagen: 'langsam', drehscheibe: 'drehen' }, supermarkt: { einkaufswagen: 'langsam' }, bahnhof: { triebwagen: 'zug', dampflok: 'zug', bus: 1 },
  zimmer: { kleinwagen: 1, auto: 1, taxi: 1, bus: 1, lieferwagen: 1 },
  dorf: { auto: 1, kleinwagen: 1, taxi: 1, lieferwagen: 1 },
  baustelle: { lkw: 1, lieferwagen: 1, betonmischer: 1, walze: 'langsam', bagger: 'langsam' },
  hof: { traktor: 'langsam', maehdrescher: 'langsam' },
  weihnacht: { schlitten: 'langsam', karussell: 'drehen', pyramide: 'drehen' },
  weltraum: { rover: 'langsam', ufo: 'kreis' },
  stadt: { auto: 1, kleinwagen: 1, taxi: 1, bus: 1, lieferwagen: 1 },
  rummel: { autoscooter: 'scooter', karussell: 'drehen', kettenkarussell: 'drehen', bimmellok: 'bimmel', bimmelwagen: 'bimmel' }
};
/* 🔊 Sonder-Geräusche beim Fressen (alles andere: blubb / tock / pling / kling je nach Stoff) */
var SONDERKLANG = { pupskissen: 'pups', luftballon: 'plopp', troete: 'troet', autoscooter: 'hupe', auto: 'hupe', kleinwagen: 'hupe', taxi: 'hupe', bus: 'hupe',
  lieferwagen: 'hupe', lkw: 'hupe', betonmischer: 'hupe', traktor: 'hupe', eiswagen: 'hupe', bobbycar: 'hupe', dampflok: 'tuut', triebwagen: 'tuut', bimmellok: 'tuut',
  dosenwerfen: 'scheppern', popcornwagen: 'poppen', popcorn: 'poppen', gluecksradstand: 'ratter', karussell: 'orgel', kettenkarussell: 'orgel' };
SONDERKLANG.autoscooter = 'bzzt';
var SONDERPAUSE = { troet: 0.7, tuut: 1.0, orgel: 1.1, ratter: 0.8, pups: 0.6, poppen: 0.5, scheppern: 0.5 };
var FAHRGESCHAEFT = { karussell: 1, kettenkarussell: 1, bimmellok: 1, autoscooter: 1, riesenrad: 1 };
/* 💛 Lieblingsessen je Level: eine Sorte, von der es in der Welt reichlich gibt – zählt doppelt.
   Die Auswahl hängt nur von Welt + Stufe + Level-Nummer ab, damit Level-Seite und Spiel dasselbe zeigen. */
var LIEB_CACHE = {};
function liebKandidaten(thema, stufe, welt) {
  var key = thema + '|' + Math.min(3, stufe || 0);
  if (LIEB_CACHE[key]) return LIEB_CACHE[key];
  welt = welt || L.baueWelt(thema, 777, null, stufe || 0);
  var zahl = {}; welt.objekte.forEach(function (o) { if (!o.boss && !o.ruht) zahl[o.typ] = (zahl[o.typ] || 0) + 1; });
  function anzahl(a) { var n = 0; a[0].split(' ').forEach(function (k) { n += zahl[k] || 0; }); return n; }
  // nicht zu selten (sonst merkt man nichts) und nicht massenhaft (777 Karotten = viel zu viele Taler und Riesen-Wachstum)
  var kand = AUFG.filter(function (a) { var n = anzahl(a); return n >= 30 && n <= 220; });
  if (!kand.length) kand = AUFG.filter(function (a) { return anzahl(a) >= 30; }).sort(function (a, b) { return anzahl(a) - anzahl(b); }).slice(0, 1);
  // im Supermarkt lieber die eigenen Waren (Dosen, Milch, Käse …) statt Kuchen von nebenan
  if (thema === 'supermarkt' && SORTEN.supermarkt) {
    var eigen = {}; SORTEN.supermarkt.keys.split(' ').forEach(function (k) { eigen[k] = 1; });
    var nur = kand.filter(function (a) { return a[0].split(' ').some(function (k) { return eigen[k]; }); });
    if (nur.length >= 2) kand = nur;
  }
  return (LIEB_CACHE[key] = kand);
}
L.lieblingFuer = function (cfg, welt) {
  if (!cfg || !L.THEMEN[cfg.thema] || (cfg.modus !== 'abenteuer' && cfg.modus !== 'endlos')) return null;
  var kand = liebKandidaten(cfg.thema, cfg.stufe, welt); if (!kand.length) return null;
  var a = kand[Math.abs((cfg.level || cfg.welten || 0) * 7 + (cfg.seed || 0)) % kand.length], keys = {};
  a[0].split(' ').forEach(function (k) { keys[k] = 1; });
  return { sym: a[1], name: a[2], keys: keys };
};

function freiePosition(M, x0, z0, such, frei, rnd) {
  for (var v = 0; v < 60; v++) {
    var a = rnd() * PI * 2, d = such * Math.sqrt(rnd()), x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d;
    var b = M.welt.groesse[0] / 2 - frei - 1, t = M.welt.groesse[1] / 2 - frei - 1;
    if (Math.abs(x) > b || Math.abs(z) > t) continue;
    var ok = true;
    M.suche(x, z, frei + 2, function (o) { if (!ok || o.zustand === 4) return; if (Math.hypot(o.x - x, o.z - z) < o.rad + frei) ok = false; });
    if (ok) return { x: x, z: z };
  }
  return { x: x0, z: z0 };
}

/* =======================================================================
   L.Runde(S, cfg)   cfg = { modus:'abenteuer'|'duell'|'endlos'|'tages', thema, seed, stimmung, stufe, zeit, level, bots }
   ======================================================================= */
L.Runde = function (S, cfg) {
  var M = S.motor, W = S.wurzel, D = S.daten, K = L.Klang;
  if (!cfg.vorschau) K.klangArt = (D.loch && D.loch.klang) || 'standard';     // 🔊 eigener Schluck-Klang aus der Werkstatt
  var th = L.THEMEN[cfg.thema], rnd = L.zufall((cfg.seed || 1) * 31 + 7);
  function AW(id) { return L.ausbauWert ? L.ausbauWert(D, id) : 0; }      // ⬆️ Ausbau-Wirkung (endlos, sanft gedeckelt – loch-ausbau.js)
  var R = { cfg: cfg, laeuft: false, pause: false, fertig: false };

  /* ---- Welt bauen ---- */
  var welt = L.baueWelt(cfg.thema, cfg.seed, cfg.stimmung, cfg.stufe || 0);
  if (L.ringErlaubt && L.ringErlaubt(cfg)) L.ringBauen(welt, cfg);      // 💥 hinter dem Zaun liegt schon die nächste Welt
  var liebling = cfg.vorschau ? null : L.lieblingFuer(cfg, welt), liebN = 0;
  var extraTypen = cfg.zeit ? ['x_stern', 'x_uhr', 'x_magnet', 'x_blitz'] : ['x_stern', 'x_magnet', 'x_blitz'];
  var mitSuche = !cfg.vorschau && (cfg.modus === 'abenteuer' || cfg.modus === 'endlos');
  if (!cfg.vorschau) extraTypen.push('x_geschenk');
  if (mitSuche) extraTypen.push('x_truhe');
  var ANZ = { x_geschenk: 2, x_stern: cfg.vorschau ? 3 : 9, x_truhe: 1 };
  extraTypen.forEach(function (t) { for (var i = 0; i < (ANZ[t] || 3); i++) welt.objekte.push({ typ: t, x: 0, z: 0, ry: 0, s: 1, ruht: true }); });
  // Vorrat für den Leckerli-Regen (liegt unsichtbar bereit)
  var futterTyp = !cfg.vorschau && FUTTER[cfg.thema] && L.TYPEN[FUTTER[cfg.thema]] ? FUTTER[cfg.thema] : null;
  if (futterTyp) for (var fi = 0; fi < 16; fi++) welt.objekte.push({ typ: futterTyp, x: 0, z: 0, ry: 0, s: 1, ruht: true });
  // 🌶️ Würze (nur im Abenteuer): eine Extra-Regel für die ganze Runde
  var wz = !cfg.vorschau && cfg.modus === 'abenteuer' && L.WUERZEN[cfg.wuerze] ? cfg.wuerze : null;
  if (wz === 'regen') {     // 🌧️ Happen-Regen: Vorrat, der später vom Himmel fällt
    var rt = (REGEN_TYPEN[cfg.thema] || 'apfel donut ball').split(' ').filter(function (k) { return !!L.TYPEN[k]; });
    if (!rt.length) rt = ['apfel'];
    for (var ri = 0; ri < 36; ri++) welt.objekte.push({ typ: rt[ri % rt.length], x: 0, z: 0, ry: 0, s: 1, ruht: true, daten: { regen: true } });
  }
  // 🏅 Ersatz-Zwischenriese je Welt (nur falls dort nichts Besonderes in passender Größe steht)
  var spezialTyp = !cfg.vorschau && !cfg.ohneMini && cfg.modus !== 'duell' && cfg.modus !== 'schatz' && L.MINI_SPEZIAL[cfg.thema] && L.TYPEN[L.MINI_SPEZIAL[cfg.thema]] ? L.MINI_SPEZIAL[cfg.thema] : null;
  if (spezialTyp) welt.objekte.push({ typ: spezialTyp, x: 0, z: 0, ry: 0, s: 1, ruht: true });
  M.ladeWelt(welt);
  var extras = M.objekte.filter(function (o) { return o.extra; });
  var futterVorrat = futterTyp ? M.objekte.filter(function (o) { return o.zustand === 4 && !o.extra && o.typ.key === futterTyp && !(o.daten && o.daten.regen); }) : [];
  var regenVorrat = wz === 'regen' ? M.objekte.filter(function (o) { return o.zustand === 4 && o.daten && o.daten.regen; }) : [];
  M.schwereF = wz === 'mond' ? 0.32 : 1;
  var spezialO = spezialTyp ? M.objekte.filter(function (o) { return o.zustand === 4 && !o.extra && o.typ.key === spezialTyp; }).pop() || null : null;
  var truheX = extras.filter(function (o) { return o.typ.key === 'x_truhe'; })[0] || null;
  var boss = M.objekte.filter(function (o) { return o.boss; })[0] || null;

  /* ---- Wachstum: so eingestellt, dass man das Riesen-Ding nach gut der Hälfte schlucken kann ---- */
  var r0 = th.r0 * (1 + AW('start'));
  var wettlauf = cfg.spielart === 'wettlauf' && !cfg.vorschau;      // 🏁 Spielart Wettlauf: wie ein Duell, aber ohne Löcher-Schlucken
  var duell = cfg.modus === 'duell' || wettlauf, sauseModus = cfg.modus === 'sause' && !!L.SauseLogik;
  var rZiel = boss ? boss.minBreite / 2 / 0.95 + 0.3 : th.r0 * 14;
  var anteil = duell ? 0.2 : (th.anteil || 0.42);
  var C = cfg.C || th.C || 0.18;
  R.C = C; void anteil;
  /* 🏅 Zwischenriese: ein mittelgroßes Ding, das nach gut der halben Strecke passt – kleines Ziel mittendrin */
  var mini = null, miniPasst = false, miniWeg = false;
  if (!cfg.vorschau && !cfg.ohneMini && !duell && cfg.modus !== 'schatz') {
    var rM = r0 * Math.pow(rZiel / r0, 0.5), weite = Math.min(welt.groesse[0], welt.groesse[1]) / 2, wieOft = {};
    M.objekte.forEach(function (o) { if (o.zustand === 0 && !o.zusatz) wieOft[o.typ.key] = (wieOft[o.typ.key] || 0) + 1; });
    var LANGWEILIG = { stein: 1, fels: 1, baum: 1, busch: 1, hecke: 1, zaun: 1, tanne: 1, laterne: 1, poller: 1 }, fahrArt = FAHRER[cfg.thema] || {};
    function miniSuche(band) {
      var best = null;
      M.objekte.forEach(function (o) {
        if (o.zustand !== 0 || o.boss || o.extra || o.zusatz || o.minBreite < band[0] * rM || o.minBreite > band[1] * rM) return;
        if (fahrArt[o.typ.key] === 'zug') return;                // Züge sollen fahren, nicht als Mutprobe stehen bleiben
        if (band[4] < 1e9 && (LANGWEILIG[o.typ.key] || wieOft[o.typ.key] > band[4])) return;
        var d = Math.hypot(o.x, o.z) / weite; if (d < band[2] || d > band[3]) return;
        if (!best || o.groesse > best.groesse) best = o;
      });
      return best;
    }
    // 1. etwas Besonderes, das schon in der Welt steht (selten) – 2. sonst ein eigenes Riesen-Ding hinstellen – 3. sonst irgendwas Passendes
    mini = miniSuche([1.5, 1.85, 0.15, 0.55, 6]) || miniSuche([1.3, 1.9, 0.08, 0.7, 12]);
    if (!mini && spezialO) {
      var sb = L.geometrie(spezialO.typ).boundingBox, smin = Math.min(sb.max.x - sb.min.x, sb.max.z - sb.min.z) || 1;
      var sS = 1.62 * rM / smin, sFrei = Math.max(sb.max.x - sb.min.x, sb.max.z - sb.min.z) * sS * 0.6;
      var sp0 = null;
      for (var sv = 0; sv < 90 && !sp0; sv++) {        // nur wo wirklich Platz ist – nie in Häuser hinein (später auch etwas weiter weg suchen)
        var sa = rnd() * PI * 2, sd = weite * (sv < 40 ? 0.22 + rnd() * 0.3 : 0.15 + rnd() * 0.5), sx = Math.cos(sa) * sd, sz = Math.sin(sa) * sd, frei = true;
        if (Math.abs(sx) > welt.groesse[0] / 2 - sFrei - 2 || Math.abs(sz) > welt.groesse[1] / 2 - sFrei - 2) continue;
        if (welt.sperr && welt.sperr.some(function (q) { return sx > q[0] - sFrei && sx < q[1] + sFrei && sz > q[2] - sFrei && sz < q[3] + sFrei; })) continue;   // nie aufs Gleis
        if (Math.hypot(sx, sz - welt.groesse[1] * 0.14) < sFrei + (sv < 60 ? 12 : 7)) continue;          // nicht direkt neben dem Startplatz
        // kleines Naschzeug zählt nicht als „besetzt“ (das räumt der Riese gleich weg) – alles Größere schon
        M.suche(sx, sz, sFrei + 20, function (o) { if (frei && o.zustand !== 4 && o.groesse >= 1.2 && Math.hypot(o.x - sx, o.z - sz) < o.rad + sFrei) frei = false; });
        if (frei) sp0 = { x: sx, z: sz };
      }
      if (sp0 && M.belebe(spezialO, sp0.x, sp0.z, sS)) {
        var di = M.dreher.indexOf(spezialO); if (di >= 0) M.dreher.splice(di, 1);   // steht still, dreht sich nicht wie ein Extra
        spezialO.zusatz = true; spezialO.riese = true; mini = spezialO;
        var drunter = []; M.suche(sp0.x, sp0.z, sFrei + 4, function (o) { if (o !== spezialO && o.zustand === 0 && o.groesse < 1.2 && Math.hypot(o.x - sp0.x, o.z - sp0.z) < sFrei + o.rad * 0.5) drunter.push(o); });
        drunter.forEach(function (o) { M.ruhe(o); });                                   // was genau darunter läge, verschwindet still
      }
    }
    if (!mini) mini = miniSuche([1.25, 1.9, 0.08, 0.7, 1e9]);
    if (mini) mini.mini = true;
  }
  /* 🚗 Verkehr: ein paar Fahrzeuge fahren auf freier Strecke hin und her (wenden am Ende), Ufos kreisen.
     Nur solange sie ruhen – kommt ein Loch nah, übernimmt die Physik und sie bleiben stehen. Erwischen = +2 Taler. */
  var verkehr = [];
  (function verkehrAufbauen() {
    var arten = FAHRER[cfg.thema]; if (!arten || cfg.ohneVerkehr) return;
    var vr = L.zufall((cfg.seed || 1) * 13 + 5), kand = [], yA = new window.THREE.Vector3(0, 1, 0);
    M.objekte.forEach(function (o) { if (o.zustand === 0 && !o.boss && !o.extra && !o.mini && !o.zusatz && !o.skript && arten[o.typ.key]) kand.push(o); });
    for (var i = kand.length - 1; i > 0; i--) { var j = Math.floor(vr() * (i + 1)), t = kand[i]; kand[i] = kand[j]; kand[j] = t; }
    // 🎠 Karussells drehen sich nur auf der Stelle – zählen nicht als Fahrzeug
    kand = kand.filter(function (o) { if (arten[o.typ.key] !== 'drehen') return true; o.dreht = true; verkehr.push({ o: o, drehen: true, ry0: o.ry, v: (0.45 + vr() * 0.2) * (vr() < 0.5 ? 1 : -1) }); return false; });
    // 🏎️ Autoscooter: alle fahren hintereinander auf einer Oval-Bahn im Feld (gleich schnell → nie ineinander)
    var bahn = welt.scooterBahn;
    if (bahn) {
      var sc = kand.filter(function (o) { return arten[o.typ.key] === 'scooter'; }).slice(0, 8), dir = vr() < 0.5 ? 1 : -1;
      sc.forEach(function (o, n) { verkehr.push({ o: o, kreis: true, scooter: true, wack: 0.18, bx: bahn.x, bz: bahn.z, rk: bahn.rx, rkz: bahn.rz, a: n / sc.length * PI * 2, v: 0.36 * dir, wob: vr() * PI * 2 }); });
      kand = kand.filter(function (o) { return sc.indexOf(o) < 0; });
    }
    // 🚂 Bimmelbahn: Lok + Wagen fahren gemeinsam im Kreis (Lok vorneweg – die Welt stellt sie schon richtig hin)
    var bim = welt.bimmelBahn;
    if (bim) {
      var zug = kand.filter(function (o) { return arten[o.typ.key] === 'bimmel'; });
      zug.forEach(function (o) { verkehr.push({ o: o, kreis: true, scooter: true, wack: 0, bx: bim.x, bz: bim.z, rk: bim.r, a: Math.atan2(o.z - bim.z, o.x - bim.x), v: 0.32 }); });
      kand = kand.filter(function (o) { return zug.indexOf(o) < 0; });
    }
    var dreherN = verkehr.length;
    function frei(o, px, pz, rr) {
      if (Math.abs(px) > welt.groesse[0] / 2 - rr - 1 || Math.abs(pz) > welt.groesse[1] / 2 - rr - 1) return false;
      var ok = true;
      M.suche(px, pz, rr + 4, function (b) { if (!ok || b === o || b.zustand === 4 || b.extra || b.groesse < o.groesse * 0.3) return; if (Math.hypot(b.x - px, b.z - pz) < rr + b.rad * 0.85) ok = false; });
      return ok;
    }
    var wege = [];
    function punktStrecke(px, pz, ax, az, ex, ez) {
      var vx = ex - ax, vz = ez - az, l2 = vx * vx + vz * vz, t = l2 ? Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / l2)) : 0;
      return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
    }
    function streckenAbstand(ax, az, ex, ez, wg) {     // kleinster Abstand zweier Strecken (Schnitt → 0)
      var d1x = ex - ax, d1z = ez - az, d2x = wg.ex - wg.ax, d2z = wg.ez - wg.az, nn = d1x * d2z - d1z * d2x;
      if (Math.abs(nn) > 1e-9) {
        var s = ((wg.ax - ax) * d2z - (wg.az - az) * d2x) / nn, t = ((wg.ax - ax) * d1z - (wg.az - az) * d1x) / nn;
        if (s >= 0 && s <= 1 && t >= 0 && t <= 1) return 0;
      }
      return Math.min(punktStrecke(ax, az, wg.ax, wg.az, wg.ex, wg.ez), punktStrecke(ex, ez, wg.ax, wg.az, wg.ex, wg.ez),
        punktStrecke(wg.ax, wg.az, ax, az, ex, ez), punktStrecke(wg.ex, wg.ez, ax, az, ex, ez));
    }
    for (var k = 0; k < kand.length && verkehr.length - dreherN < 6; k++) {
      var o = kand[k], art = arten[o.typ.key], scooter = art === 'scooter';
      if (verkehr.some(function (v) { return !v.drehen && Math.hypot(v.bx - o.x, v.bz - o.z) < (scooter && v.scooter ? 4 : 25); })) continue;   // schön verteilt (Autoscooter dürfen dicht beieinander kurven)
      if (verkehr.filter(function (v) { return v.o.typ === o.typ; }).length >= (scooter ? 4 : 3)) continue;         // gemischt: höchstens 3 je Sorte
      if (art === 'kreis' || scooter) {
        var rk = scooter ? Math.max(2.2, o.groesse * 1.1) : Math.max(3, o.groesse * 1.4), ok = true;
        for (var w = 0; w < 12 && ok; w++) { var a = w / 12 * PI * 2; ok = frei(o, o.x + Math.cos(a) * rk - rk, o.z + Math.sin(a) * rk, o.rad * 0.8); }
        if (!ok) continue;
        var kx = o.x - rk, rUfo = rk + o.groesse / 2;
        if (wege.some(function (wg) { return punktStrecke(kx, o.z, wg.ax, wg.az, wg.ex, wg.ez) < rUfo + wg.b + 0.8; })) continue;
        wege.push({ ax: kx, az: o.z, ex: kx, ez: o.z, b: rUfo });
        verkehr.push({ o: o, kreis: true, scooter: scooter, bx: kx, bz: o.z, rk: rk, a: 0, v: scooter ? (0.7 + vr() * 0.3) * (vr() < 0.5 ? 1 : -1) : 0.5 + vr() * 0.3 });
        continue;
      }
      // vorwärts fahren: alle Fahrzeug-Modelle schauen nach +x (Frontscheibe/Fahrerhaus vorn)
      var dx = Math.cos(o.ry), dz = -Math.sin(o.ry);
      var halb = o.w / 2, breit = o.d / 2 * 0.95, max = art === 'zug' ? welt.groesse[0] : Math.max(8, o.w * 5), vor = 0, zur = 0;
      while (vor < max && frei(o, o.x + dx * (vor + halb + 1), o.z + dz * (vor + halb + 1), breit)) vor += 1;
      while (zur < max && frei(o, o.x - dx * (zur + halb + 1), o.z - dz * (zur + halb + 1), breit)) zur += 1;
      if (vor + zur < Math.max(4, o.w * 1.5)) continue;   // zu wenig Platz → bleibt stehen
      // Fahrwege dürfen sich nicht kreuzen (sonst führe ein Auto durchs andere)
      var ax = o.x - dx * (zur + halb), az = o.z - dz * (zur + halb), ex = o.x + dx * (vor + halb), ez = o.z + dz * (vor + halb);
      if (wege.some(function (wg) { return streckenAbstand(ax, az, ex, ez, wg) < breit + wg.b + 0.8; })) continue;
      wege.push({ ax: ax, az: az, ex: ex, ez: ez, b: breit });
      var tempo = art === 'zug' ? Math.min(4, 1.5 + o.w * 0.15) : Math.min(art === 'langsam' ? 1.6 : 3.6, (art === 'langsam' ? 0.6 : 1.2) + o.w * 0.3);
      // 🚂 Züge drehen sich nicht um: kurz halten (wie am Bahnsteig), dann rückwärts zurück
      verkehr.push({ o: o, bx: o.x, bz: o.z, dx: dx, dz: dz, von: -zur, bis: vor, p: 0, r: vr() < 0.5 ? 1 : -1, v: tempo, ry0: o.ry, wende: 0, zug: art === 'zug', halt: 0 });
    }
    verkehr.forEach(function (v) { v.o.faehrt = !v.drehen; v.yA = yA; });
  })();
  function verkehrSchritt(dt) {
    for (var i = verkehr.length - 1; i >= 0; i--) {
      var v = verkehr[i], o = v.o;
      if (o.zustand !== 0) { o.faehrt = !v.drehen && (o.zustand === 1 || o.zustand === 3); o.dreht = false; o.faehrtBis = laufzeit + 5; verkehr.splice(i, 1); continue; }   // Loch ist da → Physik übernimmt (nur kurz zählt es noch als „erwischt“)
      if (v.drehen) {                           // 🎠 Karussell dreht sich auf der Stelle
        o.q.setFromAxisAngle(v.yA, v.ry0 + laufzeit * v.v);
      } else if (v.kreis) {
        v.a += dt * v.v; var rz2 = v.rkz || v.rk;
        o.x = v.bx + Math.cos(v.a) * v.rk; o.z = v.bz + Math.sin(v.a) * rz2;
        if (v.scooter) {                         // Autoscooter: Nase immer in Fahrtrichtung, leicht schlingernd
          var sv = v.v > 0 ? 1 : -1, vx = -Math.sin(v.a) * v.rk * sv, vz = Math.cos(v.a) * rz2 * sv;
          o.q.setFromAxisAngle(v.yA, Math.atan2(-vz, vx) + (v.wack ? Math.sin(laufzeit * 2.6 + (v.wob || 0)) * v.wack : 0));
        } else { o.y = o.h * 0.08 * (1 + Math.sin(laufzeit * 2.2 + o.id)); o.q.setFromAxisAngle(v.yA, -v.a); }
      } else if (v.halt > 0) {                  // Zug steht kurz am Ende der Strecke
        v.halt = Math.max(0, v.halt - dt);
      } else if (v.wende > 0) {                 // am Ende sanft eine halbe Drehung
        v.wende = Math.max(0, v.wende - dt);
        var w = 1 - v.wende / 0.9, s = w * w * (3 - 2 * w);
        o.q.setFromAxisAngle(v.yA, v.hStart + PI * s);
      } else {
        v.p += v.r * v.v * dt;
        var hJetzt = v.ry0 + (v.zug || v.r > 0 ? 0 : PI);
        if (v.p >= v.bis) { v.p = v.bis; v.r = -1; if (v.zug) v.halt = 1.8; else { v.wende = 0.9; v.hStart = hJetzt; } }
        else if (v.p <= v.von) { v.p = v.von; v.r = 1; if (v.zug) v.halt = 1.8; else { v.wende = 0.9; v.hStart = hJetzt; } }
        o.x = v.bx + v.dx * v.p; o.z = v.bz + v.dz * v.p;
        o.q.setFromAxisAngle(v.yA, hJetzt);
      }
      var zk = M._key(Math.floor(o.x / M.zelle), Math.floor(o.z / M.zelle));
      if (zk !== o.zk) { M._indexRaus(o); M._indexRein(o); }
      M._zeichne(o);
    }
  }
  /* 😨 Wer ins Loch passt, zittert ein bisschen (Riesen-Ding und Zwischenriese) – so sieht man: jetzt bin ich dran! */
  var zitterQ = new window.THREE.Quaternion(), zitterAchse = new window.THREE.Vector3(0, 0, 1);
  function zittern(o, an, staerke) {
    if (!o) return;
    if (an && (o.zustand === 0 || o.zustand === 2) && !o.faehrt && !o.dreht) {   // was sich gerade dreht (Karussell), wackelt nicht – sonst ruckelt es
      if (!o._q0) o._q0 = o.q.clone();
      var wa = staerke ? Math.sin(laufzeit * 26) * staerke : Math.sin(laufzeit * 17 + (o.id || 0)) * 0.03 * (0.55 + 0.45 * Math.sin(laufzeit * 2.1));
      o.q.copy(o._q0).multiply(zitterQ.setFromAxisAngle(zitterAchse, wa)); M._zeichne(o);
    } else if (o._q0) { if (o.zustand === 0 || o.zustand === 2) { o.q.copy(o._q0); M._zeichne(o); } o._q0 = null; }
  }
  /* 🙅 „Zu groß!“: was das Loch berührt, aber noch nicht schlucken kann, schüttelt kurz den Kopf – so sieht man, WELCHES Ding gemeint ist */
  var nein = null, neinZuletzt = null, neinT = -9;
  function neinSchritt() {
    if (!nein) return;
    var an = laufzeit < nein.bis && nein.o.zustand !== 4;
    zittern(nein.o, an, 0.06 * Math.max(0, (nein.bis - laufzeit) / 0.7));
    if (!an) nein = null;
  }
  /* 👆 Allererstes Level: ein Schild zeigt auf etwas Kleines – „Fahr hier drunter!“ */
  var ersterTipp = !cfg.vorschau && !cfg.sim && (cfg.ersterTipp || (cfg.modus === 'abenteuer' && cfg.level === 1 && S.daten && S.daten.level <= 1));
  var ersterTag = ersterTipp ? h('div', { class: 'ln-name ln-erst-tag', text: '⬇ ¡Ponte aquí debajo!', style: { display: 'none' } }) : null, ersterZiel = null, ersterWahlT = -9;
  function ersterSchritt(bw, bh) {
    if (!ersterTag) return;
    if (du.gefressen >= 4 || laufzeit > 30) { ersterTag.remove(); ersterTag = null; return; }
    var sichtbar = ersterZiel && ersterTag.style.display !== 'none';
    if (!ersterZiel && laufzeit - ersterWahlT < 0.5) return;          // nichts gefunden → nicht jedes Bild neu suchen
    if (!ersterZiel || ersterZiel.zustand >= 3 || (!sichtbar && laufzeit - ersterWahlT > 1.2)) {
      ersterWahlT = laufzeit;
      var l = du.loch, best = null, bd = 1e9;
      M.objekte.forEach(function (o) { if (o.zustand !== 0 || o.skript || o.extra || o.minBreite > l.rSicht * 1.6) return; var d = Math.hypot(o.x - l.x, o.z - l.z) + (Math.abs(o.x - l.x) < l.rSicht * 1.5 ? l.rSicht * 2 : 0); if (d > l.rSicht * 3 && d < bd) { var q0 = M.aufSchirm(o.x, 0.3, o.z); if (q0.vorne && q0.x > 90 && q0.y > 170 && q0.x < bw - 90 && q0.y < bh - 120) { bd = d; best = o; } } });   // gut sichtbar, nicht direkt über dem „Du“-Schild
      ersterZiel = best; if (!best) { ersterTag.style.display = 'none'; return; }
    }
    var q = M.aufSchirm(ersterZiel.x, (ersterZiel.h || 0.5) * 1.1 + 0.2, ersterZiel.z);
    if (q.vorne && q.x > 90 && q.y > 160 && q.x < bw - 90 && q.y < bh - 120) { ersterTag.style.display = ''; ersterTag.style.left = q.x + 'px'; ersterTag.style.top = (q.y - 6) + 'px'; }
    else ersterTag.style.display = 'none';
  }
  function miniName() { return mini ? (mini.riese ? 'Súper ​' : '') + (L.dingName ? L.dingName(mini.typ.key) : 'Minijefe') : ''; }
  /* Mitwachs-Hilfe: wer hinter dem Plan liegt, wächst schneller (bis ×4), wer weit vorn ist, etwas langsamer.
     Plan: nach ~60 % der Zeit passt das Riesen-Ding hinein. So bleibt niemand stecken und nichts ist nach 30 s leer. */
  var planDauer = (cfg.zeit ? cfg.zeit : 110) * 0.6;
  function gummi(sp) {
    if (cfg.ohneGummi) return 1;
    var t = Math.min(1, laufzeit / planDauer), plan = r0 * Math.pow(rZiel / r0, t), r = sp.loch.rSicht;
    var g = Math.max(0.5, Math.min(4, Math.pow(plan / r, 2)));
    return duell && sp.istDu ? g * 1.2 : g;   // im Duell hat man selbst einen kleinen Vorteil
  }

  /* ---- Löcher ---- */
  var B = welt.groesse[0], T2 = welt.groesse[1];
  var spieler = [];
  function neuerSpieler(name, istDu, x, z, farbe, ki) {
    var lo = M.neuesLoch({ x: x, z: z, r: r0, sog: istDu ? 1 + AW('sog') : 1 });
    var sp = { name: name, istDu: istDu, loch: lo, basis: r0, xpF: 0, punkte: 0, gefressen: 0, wartet: 0, ki: null, vx: 0, vz: 0, farbe: farbe };
    if (istDu) M.setzeLook(lo, S.look()); else M.setzeLook(lo, { farbe: farbe, breite: 0.09, schein: farbe });
    if (ki) sp.ki = new L.KI(M, lo, ki, function () { return spieler.map(function (s) { return s.loch; }); });
    spieler.push(sp);
    return sp;
  }
  var startPos = welt.start && !duell ? { x: welt.start.x, z: welt.start.z } : freiePosition(M, 0, duell ? 0 : T2 * 0.14, duell ? B * 0.3 : 8, r0 * 3, rnd);
  var du = neuerSpieler('Tú', true, startPos.x, startPos.z, null, cfg.autopilot ? (cfg.autoStaerke || 0.9) : 0);
  var stufe = L.stufeVon ? L.stufeVon(D) : { zeitF: 1, bot: 0 };     // ⚙️ Entspannt / Normal / Profi
  if (duell) {
    var botN = wettlauf ? 3 : (cfg.bots || 5);
    L.NAMEN_KI.slice(0, botN).forEach(function (n, i) {
      var a = i / botN * PI * 2 + 0.6, p = freiePosition(M, Math.cos(a) * B * 0.3, Math.sin(a) * T2 * 0.3, 14, r0 * 3, rnd);
      // Gegner werden mit jedem gewonnenen Duell etwas schlauer
      var basis = (cfg.botStaerke != null ? cfg.botStaerke : 0.25) + (cfg.autopilot ? 0 : stufe.bot);
      neuerSpieler(n.name, false, p.x, p.z, n.farbe, Math.max(0.1, Math.min(0.85, basis + 0.06 * ((i * 3) % 5))));
    });
  }
  function rVon(sp) { return Math.sqrt(sp.basis * sp.basis + C * sp.xpF); }
  /* 🧭 Spielart (Loch-Abenteuer): eigene Sterne-Regeln, eigener Balken (loch-spielarten.js) */
  var art = cfg.spielart && L.SpielartLogik && !cfg.vorschau ? L.SpielartLogik({ cfg: cfg, M: M, welt: welt, du: du, K: K, W: W, rnd: rnd, boss: boss,
    meldung: function (a, b, c) { meldung(a, b, c); }, plus: function (x, y, z, t, g) { plus(x, y, z, t, g); },
    gegessen: function () { return gegessenF; }, bossWeg: function () { return bossWeg; }, platz: function () { return rangfolge().indexOf(du) + 1; } }) : null;
  if (art && art.vorliebe && du.ki) du.ki.vorliebe = art.vorliebe;
  if (wettlauf) spieler.forEach(function (sp) { if (sp.ki) sp.ki.friedlich = true; });

  /* ---- Zähler ---- */
  var zeit = cfg.zeit ? Math.round(cfg.zeit + AW('zeit')) : 0, gesamtZeit = zeit, laufzeit = 0;
  if (zeit && (cfg.modus === 'abenteuer' || cfg.modus === 'endlos') && !cfg.autopilot) { zeit = Math.round(zeit * stufe.zeitF); gesamtZeit = zeit; }
  var abendAn = !!(cfg.zeit && !cfg.vorschau && !cfg.sim && (cfg.modus !== 'schatz' || cfg.parade) && welt.stimmung !== 'zimmer' && M.abendrot);
  var gegessenF = 0, beute = {}, sorte = {}, bossWeg = false, sternExtras = 0, serieN = 0, serieT = -9, besteSerie = 0;
  var stufeAlt = 1, sterneAlt = 0, buffs = { magnet: 0, blitz: 0 }, naechstesExtra = 12, tippZuGross = -99, hochhaeuser = 0;
  var plusZaehler = 0, plusZeit = 0, tickAlt = -1, hicksN = 0, hicksT = -99, groesstO = null, sonderT = -9, ballonN = 0, radDreh = 0;
  /* 🎡 Kleine Rummel-Freuden: Ballon-Regen nach je 10 Luftballons, Konfetti bei Fahrgeschäften, das Glücksrad schenkt manchmal eine Überraschung */
  function rummelSpass(o, k) {
    if (k === 'luftballon' && ++ballonN % 10 === 0) {
      goldTaler += 2;
      if (!cfg.sim) { if (L.ballons) L.ballons(W, 5); plus(o.x, Math.max(0, o.y) + 0.8, o.z, '🎈 +2 🪙', true); if (ballonN === 10) meldung('🎈 ¡Lluvia de globos!', '10 globos tragados: ¡+2 monedas!', '#ffb3d1'); }
    }
    if (FAHRGESCHAEFT[k] && !cfg.sim) L.konfetti(W, 22);
    if (k === 'gluecksradstand' && ueberraschung && !aktivE && radDreh < 2 && rnd() < 0.5) {
      radDreh++; var rk = belohnRad[belohnI++ % belohnRad.length];
      meldung('🎡 ¡La ruleta está girando!', 'A ver qué te toca …', '#f5d0fe');
      if (cfg.sim) ereignisStart(rk); else setTimeout(function () { if (!R.fertig && !aktivE) ereignisStart(rk); }, 1400);
    }
  }
  var schatz = cfg.modus === 'schatz', schatzRest = 0, muenzT = -1;
  var parade = !!cfg.parade, riesenN = 0, RIESE = {}; (L.PARADE_RIESEN || []).forEach(function (k) { RIESE[k] = 1; });

  /* ---- Anzeige ---- */
  var ui = h('div', { class: 'ln-spielui' });
  var balkenFuell = h('div', { class: 'ln-balken-fuell' });
  var markPos = art && art.marken ? art.marken : L.STERNE;
  var marken = cfg.endlosRinge ? [] : markPos.map(function (s) { return h('span', { class: 'ln-marke', text: '⭐', style: { left: (s * 100) + '%' } }); });
  marken.push(h('span', { class: 'ln-marke ln-krone', text: cfg.endlosRinge ? '💥' : art && art.marken ? '⭐' : '👑', style: { left: 'calc(100% - 6px)' } }));
  var fMax = 0, bossPasstGesagt = false;
  /* Wie weit bis zum Riesen-Ding? 0 = Start, 1 = es passt hinein */
  function fortschritt() { return Math.max(0, Math.min(1, Math.log(Math.min(du.loch.rSicht, rVon(du) * 1.02) / r0) / Math.log(rZiel / r0))); }
  function sterneJetzt() { return (fMax >= L.STERNE[0] ? 1 : 0) + (fMax >= L.STERNE[1] ? 1 : 0) + (bossWeg ? 1 : 0); }
  var infoL = h('span'), infoR = h('span'), groesseI = h('i');
  var zeitEl = h('div', { class: 'ln-zeit', text: '' });
  var hud = h('div', { class: 'ln-hud' },
    L.knopf('⏸', 'Pausa', function () { pausieren(); }),
    h('div', { class: 'ln-hud-mitte' },
      duell || sauseModus ? null : h('div', { class: 'ln-balken' }, balkenFuell, marken),
      h('div', { class: 'ln-info' }, infoL, infoR),
      h('div', { class: 'ln-groesse-balken' }, groesseI)),
    zeitEl);
  var buffEl = h('div', { class: 'ln-buffs' });
  var serieEl = h('div', { class: 'ln-serie' });
  var pfeil = h('div', { class: 'ln-pfeil' }, h('i'), h('b', { text: '👑' }));
  var pfeilS = h('div', { class: 'ln-pfeil ln-pfeil-schatz' }, h('i'), h('b', { text: '💰' }));
  var truheTag = h('div', { class: 'ln-name ln-truhe-tag', text: '💰 ¡Aquí!', style: { display: 'none' } });
  var pfeilM = h('div', { class: 'ln-pfeil ln-pfeil-mini' }, h('i'), h('b', { text: '🏅' }));
  var miniTag = h('div', { class: 'ln-name ln-mini-tag', text: '🏅 Reto', style: { display: 'none' } });
  var liebZahl = h('b', { text: '0' });
  var liebEl = liebling ? h('div', { class: 'ln-lieb', title: 'Comida favorita: cuenta doble' }, h('span', { class: 'ln-lieb-sym', text: liebling.sym }), h('span', null, h('small', { text: '💛 ×2' }), liebZahl)) : null;
  var stick = h('div', { class: 'ln-stick' }, h('i'));
  var tipp = h('div', { class: 'ln-tipp', text: ('ontouchstart' in window ? '👆 Arrastra el dedo: ¡el agujero te sigue!' : '🖱️ Arrastra o usa las flechas ⬅️⬆️➡️⬇️') });
  var rangEl = duell ? h('div', { class: 'ln-rang' }) : null;
  var namen = spieler.map(function (sp) { return h('div', { class: 'ln-name' + (sp.istDu ? ' ln-du' : ''), text: sp.istDu ? '⬇ ' + S.lochName() : sp.name }); });
  var aufgEl = h('div', { class: 'ln-aufgabe', style: { display: 'none' } });
  var helferTag = h('div', { class: 'ln-name ln-helfer', text: '🐣 Ayudante', style: { display: 'none' } });
  var kroneEl = h('div', { class: 'ln-name', text: '👑', style: { display: 'none', background: 'rgba(255,200,40,.9)' } });
  var weiterWelt = null;
  if (cfg.modus === 'endlos' && cfg.endeBei) {
    weiterWelt = L.knopf('🌍', 'Siguiente mundo', function () { ende('weiter'); }, 'ln-gruen ln-mehr-welt');
    weiterWelt.style.display = 'none';
  }
  ui.appendChild(hud); ui.appendChild(buffEl); ui.appendChild(serieEl); ui.appendChild(pfeil); ui.appendChild(stick); ui.appendChild(tipp);
  if (rangEl) ui.appendChild(rangEl);
  if (duell) namen.forEach(function (n) { ui.appendChild(n); }); else if (!cfg.autopilot) { ui.appendChild(namen[0]); }
  ui.appendChild(kroneEl); ui.appendChild(aufgEl); ui.appendChild(helferTag); ui.appendChild(pfeilS); ui.appendChild(truheTag);
  if (liebEl) ui.appendChild(liebEl);
  if (ersterTag) ui.appendChild(ersterTag);
  /* 🎪 Riesen-Parade: der grüne Pfeil zeigt immer auf den nächsten (kleinsten) Riesen, der noch steht */
  function paradeNaechster(ohne) {
    var best = null;
    M.objekte.forEach(function (o) { if (o !== ohne && !o.boss && RIESE[o.typ.key] && o.zustand < 3 && (!best || o.minBreite < best.minBreite)) best = o; });
    mini = best; miniPasst = false; miniWeg = !best;
    miniTag.textContent = '🎪 Aún es muy grande';
    if (!best) { pfeilM.style.display = 'none'; miniTag.style.display = 'none'; }   // alle 9 geschafft → nur noch der gelbe Turm-Pfeil
  }
  if (parade && !cfg.vorschau) { pfeilM.lastChild.textContent = '🎪'; paradeNaechster(null); }
  if (mini) { ui.appendChild(pfeilM); ui.appendChild(miniTag); }
  if (weiterWelt) ui.appendChild(weiterWelt);
  var vorschau = !!cfg.vorschau;      // läuft nur als lebendiger Hintergrund hinter den Menüs
  if (!vorschau) W.appendChild(ui);

  /* Meldungen in der Mitte: nie übereinander – die neue schiebt die alte sanft weg, jede bleibt mind. 0,75 s lesbar */
  var meldQ = [], meldAkt = null, meldT = 0, meldTimer = 0;
  function meldung(text, klein, farbe) {
    meldQ.push([text, klein, farbe]); if (meldQ.length > 3) meldQ.splice(0, meldQ.length - 3);
    meldPumpe();
  }
  function meldPumpe() {
    if (!meldQ.length || meldTimer) return;
    var jetzt = performance.now(), warten = meldT + 750 - jetzt;
    if (warten > 0) { meldTimer = setTimeout(function () { meldTimer = 0; meldPumpe(); }, warten); return; }
    var m = meldQ.shift();
    if (meldAkt) { var alt = meldAkt; alt.classList.add('ln-weg'); setTimeout(function () { alt.remove(); }, 220); }
    var el = h('div', { class: 'ln-meldung', style: m[2] ? { color: m[2] } : null }, m[0], m[1] ? h('small', { text: m[1] }) : null);
    ui.appendChild(el); meldAkt = el; meldT = jetzt;
    setTimeout(function () { el.remove(); if (meldAkt === el) meldAkt = null; }, 1900);
    if (meldQ.length) meldPumpe();
  }
  R.meldung = meldung;
  function plus(x, y, z, text, gross) {
    if (plusZaehler > 14) return;
    var p = M.aufSchirm(x, y, z); if (!p.vorne) return;
    var el = h('div', { class: 'ln-plus' + (gross ? ' ln-gross' : ''), text: text, style: { left: p.x + 'px', top: p.y + 'px' } });
    ui.appendChild(el); plusZaehler++;
    setTimeout(function () { el.remove(); plusZaehler--; }, 1000);
  }
  /* 🎉 Große Sause: eigene Regeln (sinkende Türme, Domino-Allee, Rutsch-Berg) stecken in loch-sause.js */
  var sause = sauseModus ? L.SauseLogik({ S: S, M: M, cfg: cfg, welt: welt, du: du, K: K, W: W, ui: ui, rnd: rnd, vorschau: !!cfg.vorschau,
    meldung: meldung, plus: plus, laufzeit: function () { return laufzeit; }, zeit: function () { return zeit; }, mehrZeit: function (s) { zeit += s; }, taler: function (n) { goldTaler += n; }, B: B, T2: T2 }) : null;
  R.sause = sause;
  if (sause && du.ki && sause.ziel) du.ki.sonderZiel = sause.ziel;     // Autopilot (Probe/Hintergrund) fährt auch zu den Türmen
  /* 💥 Durchbruch: Zaun am Rand, dahinter die nächste Welt (loch-weite.js) */
  var ring = welt.ring && L.RingKette && !vorschau ? L.RingKette({ S: S, M: M, cfg: cfg, welt: welt, du: du, K: K, W: W, ui: ui, rnd: rnd,
    meldung: meldung, laufzeit: function () { return laufzeit; }, mehrZeit: function (s) { zeit += s; gesamtZeit += s; }, taler: function (n) { goldTaler += n; },
    bossWeg: function () { return bossWeg; }, pz: function () { return gegessenF / M.gesamtFlaeche; }, fort: function () { return Math.max(fMax, fortschritt()); },
    grenze: function (b, t) { B = b; T2 = t; M.welt.groesse = [b, t]; } }) : null;
  var stadtModus = !!(ring && cfg.endlosRinge);     // 🏙️ Endlos-Stadt: der Balken zeigt den Weg zum nächsten Durchbruch
  R.ring = ring;
  if (ring && du.ki && !du.ki.sonderZiel) du.ki.sonderZiel = ring.ziel;

  /* ---- Steuerung ---- */
  var tasten = {}, zieh = null, bewegt = false;
  var el = M.renderer.domElement;
  function runter(e) {
    if (R.pause || R.fertig) return;
    K.wecken();
    zieh = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
    try { el.setPointerCapture(e.pointerId); } catch (x) { /* egal */ }
    var rc = W.getBoundingClientRect();
    stick.style.display = 'block'; stick.style.left = (e.clientX - rc.left) + 'px'; stick.style.top = (e.clientY - rc.top) + 'px';
    stick.firstChild.style.transform = '';
  }
  function zug(e) {
    if (!zieh || e.pointerId !== zieh.id) return;
    zieh.dx = e.clientX - zieh.x; zieh.dy = e.clientY - zieh.y;
    var l = Math.hypot(zieh.dx, zieh.dy), m = Math.min(l, 50), k = l ? m / l : 0;
    stick.firstChild.style.transform = 'translate(' + (zieh.dx * k) + 'px,' + (zieh.dy * k) + 'px)';
    // Finger weit weggezogen: Joystick wandert mit (bequemer am Handy)
    if (l > 90) { zieh.x += zieh.dx * (1 - 90 / l); zieh.y += zieh.dy * (1 - 90 / l); var rc = W.getBoundingClientRect(); stick.style.left = (zieh.x - rc.left) + 'px'; stick.style.top = (zieh.y - rc.top) + 'px'; zieh.dx = e.clientX - zieh.x; zieh.dy = e.clientY - zieh.y; }
  }
  function hoch(e) { if (zieh && e.pointerId === zieh.id) { zieh = null; stick.style.display = 'none'; } }
  function tasteRunter(e) {
    var k = e.key; if (/^(Arrow|w|a|s|d|W|A|S|D)/.test(k)) { tasten[k.toLowerCase()] = true; K.wecken(); e.preventDefault(); }
    if (k === ' ' || k === 'p' || k === 'P') { if (!R.pause && !R.fertig) pausieren(); }
  }
  function tasteHoch(e) { tasten[e.key.toLowerCase()] = false; }
  if (!vorschau) {
    el.addEventListener('pointerdown', runter); el.addEventListener('pointermove', zug);
    el.addEventListener('pointerup', hoch); el.addEventListener('pointercancel', hoch);
    window.addEventListener('keydown', tasteRunter); window.addEventListener('keyup', tasteHoch);
  }
  function sichtWeg() { if (document.hidden && R.laeuft && !R.pause && !vorschau) pausieren(); }
  document.addEventListener('visibilitychange', sichtWeg);

  function eingabe() {
    var vx = 0, vz = 0;
    if (tasten.arrowleft || tasten.a) vx -= 1; if (tasten.arrowright || tasten.d) vx += 1;
    if (tasten.arrowup || tasten.w) vz -= 1; if (tasten.arrowdown || tasten.s) vz += 1;
    var l = Math.hypot(vx, vz); if (l > 1) { vx /= l; vz /= l; }
    if (zieh) { var d = Math.hypot(zieh.dx, zieh.dy); if (d > 5) { var k = Math.min(1, (d - 5) / 45); vx = zieh.dx / d * k; vz = zieh.dy / d * k; } }
    return { x: vx, z: vz };
  }

  /* ---- Fressen ---- */
  M.onGefressen = function (o, loch) {
    var sp = null; for (var i = 0; i < spieler.length; i++) if (spieler[i].loch === loch) { sp = spieler[i]; break; }
    if (!sp && helfer && loch === helfer.loch) sp = du;          // was das Helferlein frisst, zählt für dich
    if (!sp) return;
    if (o.extra) { if (sp.istDu) extraGefressen(o); return; }
    sp.xpF += o.flaeche * gummi(sp) * (sp.istDu && ist('regen') ? 2 : 1) * (o.regen ? 0.3 : 1); sp.gefressen++;   // Leckerli-Regen: lecker, aber kein Riesensprung
    if (vorschau) { gegessenF += o.flaeche; return; }   // Hintergrund: still, ohne Zahlen und Geräusche
    if (!sp.istDu) { sp.punkte += o.wert * 10; if (o.boss) { meldung('😮 ' + sp.name + ' ¡se tragó ' + (o.typ.boss || 'al jefe') + ' de un bocado!'); } return; }
    var echt = !o.regen && (!o.zusatz || !!(o.daten && o.daten.ring));   // Leckerli-Regen wächst mit dem Loch mit – zählt nicht als „größter Happen“ (die Nachbar-Welt schon)
    var warRegen = !!o.regen;
    if (o.regen) o.regen = false; else if (!o.zusatz) gegessenF += o.flaeche;   // Leckerli-Regen + Ersatz-Riese zählen nicht zur Welt-Prozentzahl
    if (art) art.gefressen(o, warRegen);               // 🧭 Spielart zählt mit (Sammel-Jagd, Aufräumer)
    var k = o.typ.key; beute[k] = (beute[k] || 0) + 1; var so = L.sorteVon(k); sorte[so] = (sorte[so] || 0) + 1;
    if (HOCH[k]) hochhaeuser++;
    if (liebling && liebling.keys[k]) {          // 💛 Lieblingsessen: doppelt wachsen, jedes 5. bringt einen Taler
      sp.xpF += o.flaeche * gummi(sp); liebN++;
      if (liebN % 5 === 0) { goldTaler++; if (!cfg.sim) plus(o.x, Math.max(0, o.y) + 0.7, o.z, '+1 🪙', false); }
      if (!cfg.sim) { liebZahl.textContent = liebN; liebEl.classList.remove('ln-neu'); void liebEl.offsetWidth; liebEl.classList.add('ln-neu'); }
    }
    if (o.faehrt && !(o.faehrtBis && laufzeit > o.faehrtBis)) {   // 🚗 ein fahrendes Ding erwischt (nicht: angeschubst und woanders liegen geblieben)
      o.faehrt = false; goldTaler += 2;
      if (!cfg.sim) { plus(o.x, Math.max(0, o.y) + 0.9, o.z, '¡+2 🪙 atrapadas!', true); K.muenze(); }
    }
    if (aufg && aufg.keys[k]) { aufg.hat++; if (aufg.hat >= aufg.n) aufgabeGeschafft(); else aufgAnzeigen(); }
    if (ist('gold') && ++goldZaehler % 4 === 0) { goldTaler++; if (!cfg.sim) plus(o.x, Math.max(0, o.y) + 0.6, o.z, '+1 🪙', true); }
    if (parade && RIESE[k] && !o.boss) {      // 🎪 ein Riese aus der Parade geschluckt
      riesenN++; schatzRest += 8; K.trara(false); K.vibriere([30, 20, 60]);
      if (!cfg.sim) { L.feuerwerk(W, { raketen: 2, dauer: 0.8 }); if (L.ballons) L.ballons(W, 4 + Math.min(4, riesenN)); meldung('🎪 ' + riesenN + '.º gigante', riesenN >= L.PARADE_RIESEN.length - 1 ? '¡Solo falta la torre!' : '¡Sigue así! Ahora el siguiente.', '#ffd54a'); }
      paradeNaechster(o);
    }
    if (schatz) {    // Schatzkammer: jeder Schatz bringt Taler (Münzen etwas, Truhen viel)
      schatzRest += o.boss ? 30 : (o.typ.taler || (parade ? 0.4 : 0.2)) * (o.s || 1) * 0.13; var neu = Math.floor(schatzRest);
      if (neu > 0) { schatzRest -= neu; goldTaler += neu; if (!cfg.sim) { plus(o.x, Math.max(0, o.y) + 0.6, o.z, '+' + neu + ' 🪙', neu >= 3); if (laufzeit - muenzT > 0.09) { muenzT = laufzeit; K.muenze(); } } }
    }
    // Serie
    if (laufzeit - serieT < 0.8) serieN++; else serieN = 1;
    serieT = laufzeit; besteSerie = Math.max(besteSerie, serieN);
    var mal = 1 + Math.floor(serieN / 10) * 0.1, pk = o.wert * 10 * mal;
    sp.punkte += pk;
    if (serieN >= 5) { serieEl.textContent = '😋 Racha glotona ×' + serieN; serieEl.classList.remove('ln-neu'); void serieEl.offsetWidth; serieEl.classList.add('ln-neu'); }
    if ((serieN === 40 || serieN === 100 || serieN === 200) && laufzeit - hicksT > 20) {   // 😋 „Hicks!“ – so viel am Stück, da muss das Loch mal aufstoßen (selten!)
      hicksN++; hicksT = laufzeit; goldTaler += 3;
      if (!cfg.sim) { if (K.hicks) K.hicks(); K.vibriere([15, 40, 15]); L.konfetti(W, 16); plus(du.loch.x, 0.6, du.loch.z - du.loch.rSicht * 0.8, '😋 ¡Hip! +3 🪙', true); if (hicksN === 1) meldung('😋 ¡Hip!', serieN + ' bocados seguidos: ¡+3 monedas!', '#ffb3d1'); }
      M.ruetteln = Math.max(M.ruetteln || 0, du.loch.rSicht * 0.05);
    }
    if (echt && (!groesstO || o.groesse > groesstO.groesse)) groesstO = { key: k, groesse: o.groesse };
    if (ring) ring.gefressen(o);                       // 💥 Nachbar-Welt: Prozent + Mega-Riese
    if (sause && sause.gefressen(o, loch)) return;      // 🎉 Turm-Stockwerke & Co.: Klang + Jubel macht die Sause selbst
    var r = loch.rSicht, anteilG = o.groesse / (2 * r);
    if (o.mini && !miniWeg) {                 // 🏅 Zwischenriese geschluckt: Taler + eine Überraschung obendrauf
      miniWeg = true; goldTaler += 10; K.trara(true); K.vibriere([40, 30, 80]);
      if (!cfg.sim) { L.feuerwerk(W, { raketen: 4, dauer: 1.4 }); L.konfetti(W, 40); plus(o.x, Math.max(0, o.y) + 0.8, o.z, '+10 🪙', true); }
      meldung('🏅 ¡Lo lograste!', miniName() + ' – ¡+10 monedas!', '#7ee08a');
      if (ueberraschung && !aktivE) { var bk = belohnRad[belohnI++ % belohnRad.length]; if (cfg.sim) ereignisStart(bk); else setTimeout(function () { if (!R.fertig && !aktivE) ereignisStart(bk); }, 1600); }
      M.ruetteln = Math.max(M.ruetteln || 0, r * 0.12);
    }
    if (o.boss) {
      bossWeg = true; K.fanfare(); K.vibriere([60, 40, 120]);
      if (!cfg.sim) { L.feuerwerk(W, { raketen: 7, dauer: 2.4 }); L.konfetti(W, 50); if (L.ballons) L.ballons(W, 9); }
      meldung('👑 ¡Lo lograste!', '¡Devoraste ' + (o.typ.boss || 'al gigante') + ' de un bocado!', '#ffd54a');
      M.ruetteln = r * 0.25;
    } else {
      var sk = SONDERKLANG[k], sonder = !!(sk && K[sk] && laufzeit > sonderT);   // 🔊 Pupskissen pupst, Auto hupt, Zug pfeift …
      if (sonder) { sonderT = laufzeit + (SONDERPAUSE[sk] || 0.35); K[sk](); }      // lange Klänge (Tröte, Pfiff, Orgel) stapeln sich nicht
      if (anteilG > 0.5 && o.groesse > 2.5) { K.rumms(anteilG); K.vibriere(25); M.ruetteln = Math.max(M.ruetteln || 0, r * 0.06 * anteilG); }
      else if (!sonder || serieN >= 3) K.schluck(anteilG, o.typ.laut, serieN);     // in der Mampf-Serie läuft die Melodie weiter
      rummelSpass(o, k);
    }
    var jetzt = performance.now();
    if (pk >= 1 && (anteilG > 0.25 || jetzt - plusZeit > 120)) { plusZeit = jetzt; plus(o.x, Math.max(0, o.y) + 0.3, o.z, '+' + L.zahl(pk), anteilG > 0.5 || o.boss); }
  };
  function extraGefressen(o) {
    if (o.typ.key === 'x_geschenk') { geschenkAuspacken(); return; }
    if (o.typ.key === 'x_truhe') {
      goldTaler += 20; schatzSuche = null; sucheGefunden++;
      K.trara(true); K.vibriere([40, 30, 80]);
      if (!cfg.sim) { L.feuerwerk(W, { raketen: 4, dauer: 1.2 }); L.konfetti(W, 45); plus(o.x, 1, o.z, '+20 🪙', true); }
      meldung('💰 ¡Tesoro encontrado!', '+20 monedas: ¡gran hallazgo!', '#ffd54a');
      return;
    }
    if (o.typ.key === 'x_stern' && o.regen) {
      // Stern aus dem Sternenregen: kleine Taler-Belohnung, ohne große Meldung
      o.regen = false; goldTaler += 2; du.punkte += 120 * du.loch.rSicht; K.stern(); K.vibriere(15);
      if (!cfg.sim) { plus(o.x, 0.8, o.z, '+2 🪙', false); if (laufzeit - muenzT > 0.09) { muenzT = laufzeit; K.muenze(); } }
      return;
    }
    var x = L.EXTRAS[o.typ.key]; K.extra(); K.vibriere(30);
    if (o.typ.key === 'x_stern') { sternExtras++; du.punkte += 250 * du.loch.rSicht; K.stern(); }
    if (o.typ.key === 'x_uhr') { zeit += 15; gesamtZeit += 15; }
    if (o.typ.key === 'x_magnet') buffs.magnet = 10;
    if (o.typ.key === 'x_blitz') buffs.blitz = 8;
    meldung(x.sym + ' ' + x.text, x.klein, '#ffd54a');
  }

  /* ---- Extras erscheinen lassen ---- */
  function extraSetzen() {
    if (extras.some(function (o) { return o.zustand === 0; })) return;      // höchstens EIN Extra gleichzeitig (sonst „bling bling“ ohne Ende)
    var frei = extras.filter(function (o) { return o.zustand === 4; }); if (!frei.length) return;
    var arten = {}; frei.forEach(function (o) { (arten[o.typ.key] = arten[o.typ.key] || []).push(o); });
    var wahl = [['x_stern', 4], ['x_uhr', zeit && zeit < gesamtZeit * 0.8 ? 3 : 0], ['x_magnet', 2], ['x_blitz', 2]].filter(function (a) { return arten[a[0]] && a[1] > 0; });
    if (!wahl.length) return;
    var summe = wahl.reduce(function (a, b) { return a + b[1]; }, 0), z = rnd() * summe, key = wahl[0][0];
    for (var i = 0; i < wahl.length; i++) { z -= wahl[i][1]; if (z <= 0) { key = wahl[i][0]; break; } }
    var o = arten[key][0], r = du.loch.rSicht, sicht = r * 8.5 + 7;
    var p = freiePosition(M, du.loch.x, du.loch.z, sicht * 0.75, r * 1.3, rnd);
    if (Math.hypot(p.x - du.loch.x, p.z - du.loch.z) < r * 2.5) return;
    M.belebe(o, p.x, p.z, Math.max(0.6, r * 1.1));
    o.weg = laufzeit + 15; o.regen = false;
  }

  /* ---- Überraschungen: Mini-Aufgaben + Geschenke → Bonus-Ereignisse ----
     Nicht zu oft: immer nur eine Aufgabe, Geschenke etwa einmal pro Minute. Jeder spielt in seinem Tempo. */
  var EREIGNIS = L.EREIGNISSE, ueberraschung = !vorschau && !cfg.ohneUeberraschung;
  var aktivE = null, warte = [], megaF = 1, megaZiel = 1, goldTaler = 0, goldZaehler = 0, helfer = null, helferLoch = null;
  var aufg = null, aufgAus = 0, naechsteAufgabe = 14 + rnd() * 6, aufgabenN = 0, geschenkeN = 0;
  var belohnRad = ['feuer', 'sterne', 'regen', 'mega', 'futter', 'gold'];
  if (futterVorrat.length >= 6) belohnRad.splice(3, 0, 'huepf');
  var belohnI = Math.floor(rnd() * belohnRad.length);
  var schatzSuche = null, sucheGefunden = 0, sucheUm = mitSuche && truheX ? 32 + rnd() * 30 : Infinity;
  var glueckF = Math.max(0.7, 1 - AW('glueck')), naechstesGeschenk = (40 + rnd() * 15) * glueckF;
  var geschenke = extras.filter(function (o) { return o.typ.key === 'x_geschenk'; });
  function ist(k) { return !!aktivE && aktivE.key === k; }
  function grenzen(lo) { var rand = lo.rSicht * 0.3; lo.x = Math.max(-B / 2 + rand, Math.min(B / 2 - rand, lo.x)); lo.z = Math.max(-T2 / 2 + rand, Math.min(T2 / 2 - rand, lo.z)); }

  function ereignisStart(key) {
    var E = EREIGNIS[key], basis = S.look();
    aktivE = { key: key, bis: laufzeit + E.dauer };
    meldung(E.sym + ' ' + E.name, E.klein, E.farbe); K.zauber(); K.vibriere(40);
    var dick = Math.max(0.12, basis.breite || 0.05);
    if (key === 'feuer') { M.setzeLook(du.loch, { farbe: 0xff5a00, css1: '#ff5a00', css2: '#ffd23f', muster: 'flammen', anim: 'lava', schein: 0xff3d00, scheinStark: 1, breite: dick, deko: 'flammen' }); K.knistern(E.dauer); }
    else if (key === 'gold') M.setzeLook(du.loch, { farbe: 0xffd54a, anim: 'puls', schein: 0xffb300, scheinStark: 1, breite: dick, deko: 'funkeln' });
    else if (key === 'regen') M.setzeLook(du.loch, { farbe: 0xff3b30, anim: 'regenbogen', schein: 0xffffff, scheinStark: 0.8, breite: dick, deko: 'sterne' });
    else if (key === 'mega') megaZiel = 1.5;
    else if (key === 'helfer') helferStart(E.dauer);
    else if (key === 'stopp') zeitEl.classList.add('ln-eis');
    else if (key === 'sterne') rundRegen(extras.filter(function (o) { return o.typ.key === 'x_stern' && o.zustand === 4; }).slice(0, 4), 0.7, 1.05);
    else if (key === 'futter') rundRegen(futterVorrat.filter(function (o) { return o.zustand === 4; }).slice(0, 8), 0.5, 0.95);
    else if (key === 'huepf') huepfStart();
  }
  /* 💨 Hüpf-Happen: ein paar Leckerli hüpfen davon, wenn das Loch kommt – fangen = +2 Taler (wie ein fahrendes Ding) */
  var huepfer = [], huepfY = new window.THREE.Vector3(0, 1, 0);
  function huepfStart() {
    var liste = futterVorrat.filter(function (o) { return o.zustand === 4; }).slice(0, 6);
    rundRegen(liste, 0.45, 0.7);
    liste.forEach(function (o) {
      if (o.zustand !== 0 || !o.regen) return;
      var di = M.dreher.indexOf(o); if (di >= 0) M.dreher.splice(di, 1);    // sonst schwebt/dreht der Motor es und das Hüpfen ist weg
      o.faehrt = true; o.faehrtBis = 0; o.weg = laufzeit + 22; huepfer.push({ o: o, ph: rnd() * PI * 2, wx: rnd() - 0.5, wz: rnd() - 0.5, y0: 0 });
    });
  }
  function huepfSchritt(dt) {
    var l = du.loch, r = l.rSicht, vMax = (4 + 2.2 * r) * 0.5;
    for (var i = huepfer.length - 1; i >= 0; i--) {
      var hp = huepfer[i], o = hp.o;
      if (o.zustand !== 0) { if (o.zustand !== 4) o.faehrtBis = laufzeit + 15; else o.faehrt = false; huepfer.splice(i, 1); continue; }   // Loch ist dran → bleibt liegen, zählt noch eine Weile als „gefangen“
      var dx = o.x - l.x, dz = o.z - l.z, d = Math.hypot(dx, dz) || 1, vx, vz;
      if (d < r * 7) { var f = vMax * Math.min(1, (r * 7 - d) / (r * 3) + 0.35); vx = dx / d * f + Math.sin(laufzeit * 3 + hp.ph) * f * 0.35; vz = dz / d * f + Math.cos(laufzeit * 2.6 + hp.ph) * f * 0.35; }
      else { hp.wx += (rnd() - 0.5) * dt * 2; hp.wz += (rnd() - 0.5) * dt * 2; var wl = Math.hypot(hp.wx, hp.wz) || 1; vx = hp.wx / wl * vMax * 0.25; vz = hp.wz / wl * vMax * 0.25; }
      var rand = o.rad + 1.5;
      o.x = Math.max(-B / 2 + rand, Math.min(B / 2 - rand, o.x + vx * dt)); o.z = Math.max(-T2 / 2 + rand, Math.min(T2 / 2 - rand, o.z + vz * dt));
      o.y = hp.y0 + Math.abs(Math.sin(laufzeit * 7 + hp.ph)) * Math.max(0.25, o.groesse * 0.4, o.h * 0.6);
      o.q.setFromAxisAngle(huepfY, hp.ph + laufzeit * 1.5);
      var zk = M._key(Math.floor(o.x / M.zelle), Math.floor(o.z / M.zelle));
      if (zk !== o.zk) { M._indexRaus(o); M._indexRein(o); }
      M._zeichne(o);
    }
  }
  /* Sternen-/Leckerli-Regen: Sachen ploppen im Kreis rund ums Loch auf (passen alle hinein) */
  function rundRegen(liste, gMin, gMax) {
    var r = du.loch.rSicht, n = liste.length;
    liste.forEach(function (o, i) {
      var a = i / Math.max(1, n) * PI * 2 + rnd() * 0.5, d = r * (2.2 + rnd() * 3.2);
      var x = Math.max(-B / 2 + 2, Math.min(B / 2 - 2, du.loch.x + Math.cos(a) * d)), z = Math.max(-T2 / 2 + 2, Math.min(T2 / 2 - 2, du.loch.z + Math.sin(a) * d));
      var bb = L.geometrie(o.typ).boundingBox, gr = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) || 1;
      if (!M.belebe(o, x, z, r * (gMin + rnd() * (gMax - gMin)) * 2 * 0.9 / gr)) return;
      o.weg = laufzeit + 16; o.regen = true; o.faehrt = false; o.faehrtBis = 0;   // frisch – nichts vom letzten Mal (z. B. Hüpf-Happen) bleibt hängen
    });
  }
  /* Schatzsuche: einmal pro Level liegt irgendwo eine goldene Truhe – der Pfeil zeigt hin */
  function schatzSucheStart() {
    var r = du.loch.rSicht, sicht = r * 8.5 + 7, best = null, bestD = 0;
    for (var v = 0; v < 8; v++) {
      var a = rnd() * PI * 2, d = sicht * (1.1 + rnd() * 0.5);
      var p = freiePosition(M, Math.max(-B / 2 + 6, Math.min(B / 2 - 6, du.loch.x + Math.cos(a) * d)), Math.max(-T2 / 2 + 6, Math.min(T2 / 2 - 6, du.loch.z + Math.sin(a) * d)), 6, r * 1.3, rnd);
      var dd = Math.hypot(p.x - du.loch.x, p.z - du.loch.z); if (dd > bestD) { bestD = dd; best = p; }
    }
    if (!best || bestD < r * 4) { sucheUm = laufzeit + 10; return; }
    // Größe so, dass die Truhe sicher ins Loch passt (gut 70 % vom Loch-Durchmesser)
    var tb = L.geometrie(truheX.typ).boundingBox, tgr = Math.max(tb.max.x - tb.min.x, tb.max.z - tb.min.z) || 1;
    if (!M.belebe(truheX, best.x, best.z, r * 1.45 / tgr)) return;
    truheX.weg = laufzeit + 40; schatzSuche = { o: truheX };
    meldung('🗺️ ¡Busca el tesoro!', 'Sigue la flecha hasta el cofre dorado 💰', '#ffd54a'); K.zauber();
  }
  function ereignisEnde() {
    var key = aktivE.key; aktivE = null;
    if (key === 'feuer' || key === 'gold' || key === 'regen') M.setzeLook(du.loch, S.look());
    if (key === 'mega') megaZiel = 1;
    if (key === 'helfer' && helfer) helfer.bis = laufzeit;
    if (key === 'stopp') zeitEl.classList.remove('ln-eis');
  }
  /* Helferlein: ein kleines hellblaues Loch, das 15 Sekunden für dich mitfrisst */
  function helferStart(dauer) {
    if (!helferLoch && M.loecher.length >= 6) return;
    var r = du.loch.rSicht * 0.65, a = rnd() * PI * 2;
    var x = du.loch.x + Math.cos(a) * du.loch.rSicht * 2.4, z = du.loch.z + Math.sin(a) * du.loch.rSicht * 2.4;
    if (!helferLoch) helferLoch = M.neuesLoch({ x: x, z: z, r: r * 0.3 });
    var lo = helferLoch; lo.x = x; lo.z = z; lo.rSicht = lo.r = r * 0.3; lo.aktiv = true; lo.vx = lo.vz = 0; grenzen(lo);
    M.setzeLook(lo, { farbe: 0x7dd3fc, breite: 0.12, schein: 0x38bdf8, scheinStark: 0.8, deko: 'herzen' });
    helfer = { loch: lo, ki: new L.KI(M, lo, 0.95, function () { return [lo]; }), vx: 0, vz: 0, bis: laufzeit + dauer };
  }
  function helferSchritt(dt) {
    var lo = helfer.loch, weg = laufzeit >= helfer.bis, ziel = weg ? 0.02 : du.loch.rSicht * 0.65;
    lo.rSicht += (ziel - lo.rSicht) * Math.min(1, dt * (weg ? 4 : 2)); lo.r = lo.rSicht;
    if (weg && lo.rSicht < 0.1) { lo.aktiv = false; helfer = null; helferTag.style.display = 'none'; return; }
    var st = helfer.ki.steuer(dt), v = 4 + 2.2 * lo.rSicht;
    helfer.vx += (st.x * v - helfer.vx) * Math.min(1, dt * 9); helfer.vz += (st.z * v - helfer.vz) * Math.min(1, dt * 9);
    lo.vx = helfer.vx; lo.vz = helfer.vz; lo.x += helfer.vx * dt; lo.z += helfer.vz * dt; grenzen(lo);
  }
  /* Mini-Aufgabe aussuchen: etwas, das es in der Nähe gibt und das bald ins Loch passt */
  function neueAufgabe() {
    var r = du.loch.rSicht, sicht = r * 8.5 + 7, grenze = 2 * r * 0.95 * 1.3, zahl = {}, nah = {};
    for (var i = 0; i < M.objekte.length; i++) {
      var o = M.objekte[i]; if (o.zustand !== 0 || o.skript || o.boss || o.extra || o.minBreite > grenze) continue;     // skript: noch hinter dem Zaun
      var k = o.typ.key; zahl[k] = (zahl[k] || 0) + 1;
      if (Math.hypot(o.x - du.loch.x, o.z - du.loch.z) < sicht * 2.2) nah[k] = (nah[k] || 0) + 1;
    }
    var kand = [];
    AUFG.forEach(function (a) {
      var keys = a[0].split(' '), z = 0, n = 0; keys.forEach(function (k) { z += zahl[k] || 0; n += nah[k] || 0; });
      if (z >= 7 && n >= 3) kand.push({ a: a, keys: keys, z: z, nah: n });
    });
    if (!kand.length) { naechsteAufgabe = laufzeit + 12; return; }
    var summe = 0; kand.forEach(function (c) { summe += Math.sqrt(c.nah); });
    var x = rnd() * summe, wahl = kand[0];
    for (i = 0; i < kand.length; i++) { x -= Math.sqrt(kand[i].nah); if (x <= 0) { wahl = kand[i]; break; } }
    var ks = {}; wahl.keys.forEach(function (k) { ks[k] = 1; });
    aufg = { sym: wahl.a[1], name: wahl.a[2], keys: ks, n: Math.max(4, Math.min(12, Math.min(Math.round(wahl.z * 0.3), wahl.nah + 4))), hat: 0, seit: laufzeit,
      beloh: belohnRad[belohnI++ % belohnRad.length] };
    aufgAus = 0; aufgEl.classList.remove('ln-fertig'); aufgEl.style.display = ''; aufgAnzeigen(true);
  }
  function aufgAnzeigen(neu) {
    if (!aufg) return;
    var E = EREIGNIS[aufg.beloh];
    aufgEl.innerHTML = '';
    aufgEl.appendChild(h('span', { class: 'ln-a-sym', text: aufg.sym }));
    aufgEl.appendChild(h('span', { class: 'ln-a-text' }, h('b', { text: 'Come ' + aufg.n + ' ' + aufg.name }), h('small', { text: 'Premio: ' + E.sym + ' ' + E.kurz }),
      h('i', { class: 'ln-a-balken' }, h('i', { style: { width: Math.round(aufg.hat / aufg.n * 100) + '%' } }))));
    aufgEl.appendChild(h('span', { class: 'ln-a-zahl', text: aufg.hat + '/' + aufg.n }));
    if (neu) { aufgEl.style.animation = 'none'; void aufgEl.offsetWidth; aufgEl.style.animation = ''; }
  }
  function aufgabeGeschafft() {
    var b = aufg.beloh; aufgabenN++; aufg = null;
    aufgEl.classList.add('ln-fertig'); aufgEl.innerHTML = '';
    aufgEl.appendChild(h('span', { class: 'ln-a-sym', text: '🎯' })); aufgEl.appendChild(h('b', { text: '¡Hecho! ' + EREIGNIS[b].sym + ' ' + EREIGNIS[b].kurz }));
    K.trara(false); K.vibriere([30, 30, 30]);
    if (!cfg.sim) L.feuerwerk(W, { raketen: 2, dauer: 0.7 });
    warte.push({ key: b, um: laufzeit + 1 });
    naechsteAufgabe = laufzeit + 35 + rnd() * 15; aufgAus = laufzeit + 2.5;
  }
  /* Geschenk: taucht in der Nähe auf, bleibt 25 Sekunden – drin steckt eine zufällige Überraschung */
  function geschenkSetzen() {
    var o = geschenke.filter(function (g) { return g.zustand === 4; })[0]; if (!o) return true;
    var r = du.loch.rSicht, sicht = r * 8.5 + 7, p = freiePosition(M, du.loch.x, du.loch.z, sicht * 0.6, r * 1.3, rnd);
    if (Math.hypot(p.x - du.loch.x, p.z - du.loch.z) < r * 2.5) return false;
    M.belebe(o, p.x, p.z, Math.max(0.7, r * 1.15)); o.weg = laufzeit + 25;
    meldung('🎁 ¡Un regalo!', '¡Atrápalo, tiene algo dentro!', '#ff9ad5'); K.extra();
    return true;
  }
  function geschenkAuspacken() {
    geschenkeN++;
    var pool = ['feuer', 'mega', 'gold', 'regen', 'sterne', 'futter'];
    if (futterVorrat.length >= 6) pool.push('huepf');
    if (helferLoch || M.loecher.length < 6) pool.push('helfer', 'helfer');
    if (cfg.zeit && !duell && zeit < gesamtZeit * 0.8) pool.push('stopp');
    var key = pool[Math.floor(rnd() * pool.length)], syms = pool.map(function (k) { return EREIGNIS[k].sym; }), i = 0, warten = 55;
    if (cfg.sim) { warte.push({ key: key, um: laufzeit }); return; }
    var slot = h('div', { class: 'ln-slot' }, h('small', { text: '🎁 ¿Qué habrá dentro?' }), h('b', { text: '🎁' }));
    ui.appendChild(slot); K.vibriere(30);
    (function dreh() {
      if (R.fertig) { slot.remove(); return; }
      slot.lastChild.textContent = syms[i++ % syms.length]; K.geschenkTick();
      warten *= 1.17;
      if (warten < 280) { setTimeout(dreh, warten); return; }
      slot.lastChild.textContent = EREIGNIS[key].sym; slot.firstChild.textContent = EREIGNIS[key].kurz + '!'; slot.classList.add('ln-stop');
      setTimeout(function () { slot.remove(); }, 1000);
      warte.push({ key: key, um: laufzeit + 0.2 });
    })();
  }
  function ueberraschungSchritt(dt) {
    if (aktivE && laufzeit >= aktivE.bis) ereignisEnde();
    if (!aktivE && warte.length && laufzeit >= warte[0].um) ereignisStart(warte.shift().key);
    if (!aufg && !aufgAus && laufzeit >= naechsteAufgabe && !(cfg.zeit && zeit < 15)) neueAufgabe();
    if (aufg && laufzeit - aufg.seit > 60) { aufg = null; aufgEl.style.display = 'none'; naechsteAufgabe = laufzeit + 4; }
    if (aufgAus && laufzeit >= aufgAus) { aufgAus = 0; if (!aufg) aufgEl.style.display = 'none'; }
    if (laufzeit >= naechstesGeschenk && !(cfg.zeit && zeit < 20)) naechstesGeschenk = laufzeit + (geschenkSetzen() ? (75 + rnd() * 30) * glueckF : 3);
    if (laufzeit >= sucheUm && !schatzSuche) { sucheUm = Infinity; if (!(cfg.zeit && zeit < 35)) schatzSucheStart(); }
    if (helfer) helferSchritt(dt);
    if (huepfer.length) huepfSchritt(dt);
    megaF += (megaZiel - megaF) * Math.min(1, dt * 3);
  }

  /* ---- 🌶️ Würze: was die Extra-Regel während der Runde tut ---- */
  var regenT = 3, regenFall = [], lampe = null, lampeZiel = null;
  if (wz === 'nacht' && !cfg.sim) {
    // 🔦 Taschenlampe: ein warmer Lichtkegel von oben folgt dem Loch, sonst ist alles viel dunkler als in einer normalen Nacht
    var T3 = window.THREE;
    lampe = new T3.SpotLight(0xffeccc, 3.4, 0, 0.5, 0.7, 0); lampeZiel = new T3.Object3D();
    lampe.target = lampeZiel; lampe.castShadow = false;
    M.szene.add(lampe); M.szene.add(lampeZiel);
    M.himmel.intensity *= 0.4; M.sonne.intensity *= 0.3; M.szene.environmentIntensity *= 0.35;
  }
  function regenLos() {
    var r = du.loch.rSicht, n = 5 + Math.floor(rnd() * 4), frei = regenVorrat.filter(function (o) { return o.zustand === 4; });
    for (var i = 0; i < n && i < frei.length; i++) {
      var o = frei[i], a = rnd() * PI * 2, d = r * (1.6 + rnd() * 3.4);
      var x = Math.max(-B / 2 + 2, Math.min(B / 2 - 2, du.loch.x + Math.cos(a) * d)), z = Math.max(-T2 / 2 + 2, Math.min(T2 / 2 - 2, du.loch.z + Math.sin(a) * d));
      var bb = L.geometrie(o.typ).boundingBox, gr = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) || 1;
      if (!M.belebe(o, x, z, r * (0.45 + rnd() * 0.5) * 2 * 0.9 / gr)) continue;
      var di = M.dreher.indexOf(o); if (di >= 0) M.dreher.splice(di, 1);     // nicht schweben/drehen wie ein Extra – es soll fallen
      o.weg = laufzeit + 20; o.regen = true;
      regenFall.push({ o: o, vy: -2 - rnd() * 3, h: 14 + r * 5 + rnd() * 6, dreh: (rnd() - 0.5) * 6, ph: rnd() * 6 });
    }
    if (!cfg.sim && n) K.extra();
  }
  var _wq = new window.THREE.Quaternion(), _we = new window.THREE.Euler();
  function wuerzeSchritt(dt) {
    if (wz === 'regen') {
      regenT -= dt;
      if (regenT <= 0) { regenT = 7 + rnd() * 3; regenLos(); }
      for (var i = regenFall.length - 1; i >= 0; i--) {
        var f = regenFall[i], o = f.o;
        if (o.zustand !== 0) { regenFall.splice(i, 1); continue; }       // schon im Loch (oder von der Physik übernommen)
        f.vy -= 26 * (M.schwereF || 1) * dt; f.h = Math.max(0, f.h + f.vy * dt);
        o.y = f.h; _we.set(f.ph + laufzeit * f.dreh * 0.3, f.ph, f.ph * 0.5 + laufzeit * f.dreh * 0.2); _wq.setFromEuler(_we);
        if (f.h <= 0) { o.y = 0; o.q.identity(); M._zeichne(o); regenFall.splice(i, 1); if (!cfg.sim) M.funken(o.x, o.z, Math.max(0.4, o.minBreite * 0.5), 3, 'staub'); continue; }
        M._zeichne(o, _wq);
      }
      regenVorrat.forEach(function (o) { if (o.zustand === 0 && o.weg && laufzeit > o.weg && regenFall.every(function (f) { return f.o !== o; })) M.ruhe(o); });
    }
    if (lampe) {
      var l = du.loch, hell = l.rSicht * 2.5 + 3.5, hoch = hell * 2.6;
      lampe.position.set(l.x - hell * 0.12, hoch, l.z + hell * 0.3); lampeZiel.position.set(l.x, 0, l.z - l.rSicht * 0.4);
      lampe.angle = Math.atan(hell / hoch) * 1.15; lampe.intensity = 3.4;
    }
  }

  /* ---- Duell: Löcher fressen Löcher ---- */
  function lochGegenLoch() {
    for (var a = 0; a < spieler.length; a++) for (var b = 0; b < spieler.length; b++) {
      var A = spieler[a], Bb = spieler[b]; if (a === b || A.wartet > 0 || Bb.wartet > 0 || Bb.schutz > 0) continue;
      var la = A.loch, lb = Bb.loch;
      if (la.rSicht < lb.rSicht * 1.15) continue;
      if (Math.hypot(la.x - lb.x, la.z - lb.z) > la.rSicht - lb.rSicht * 0.35) continue;
      // A schluckt B
      A.xpF += PI * lb.rSicht * lb.rSicht * 0.6 * gummi(A); A.punkte += lb.rSicht * lb.rSicht * 200;
      // wer geschluckt wurde, kommt etwas kleiner wieder – und ist kurz geschützt
      var rNeu = Math.max(r0, rVon(Bb) * (Bb.istDu ? 0.85 : 0.75)); Bb.basis = rNeu; Bb.xpF = 0; Bb.wartet = Bb.istDu ? 2 : 3; Bb.schutz = Bb.wartet + 3;
      M.lochEntfernen(lb); K.schluck(0.9); K.rumms(0.6);
      if (A.istDu) meldung('😋 ¡Te tragaste a ' + Bb.name + ' de un bocado!', null, '#ffd54a');
      else if (Bb.istDu) { meldung('😮 ' + A.name + ' ¡te tragó!', 'Enseguida sigues …', '#ff8a80'); K.autsch(); K.vibriere([80, 60, 80]); }
    }
  }
  function wiederkommen(sp) {
    var weit = null, bestD = -Infinity;
    for (var v = 0; v < 12; v++) {
      var p = freiePosition(M, (rnd() - 0.5) * B * 0.8, (rnd() - 0.5) * T2 * 0.8, 6, sp.basis * 2, rnd), dmin = 1e9;
      spieler.forEach(function (o) { if (o !== sp && o.wartet <= 0) dmin = Math.min(dmin, Math.hypot(o.loch.x - p.x, o.loch.z - p.z) - o.loch.rSicht * 3); });
      if (dmin > bestD) { bestD = dmin; weit = p; }
    }
    sp.loch.x = weit.x; sp.loch.z = weit.z; sp.loch.rSicht = sp.loch.r = sp.basis; sp.loch.aktiv = true;
  }

  /* ---- Pause ---- */
  var pauseSeite = null;
  function pausieren() {
    if (R.fertig || R.pause) return;
    R.pause = true; zieh = null; stick.style.display = 'none'; tasten = {};
    K.musik(false);
    var spalte = h('div', { class: 'ln-spalte ln-ein', style: { 'max-width': '420px', 'margin-top': '6vh' } },
      h('div', { class: 'ln-pause-titel' }, L.maskottchen(), L.titel('Pausa', 'weiss'),
        h('p', { class: 'ln-unterzeile', text: th.symbol + ' ' + th.name + (cfg.level ? ' · Nivel ' + cfg.level : '') })),
      aufg ? h('div', { class: 'ln-karte', style: { 'text-align': 'center', 'font-weight': '800' } }, '🎯 Tu misión: ' + aufg.sym + ' ' + aufg.hat + ' de ' + aufg.n + ' ' + aufg.name) : null,
      h('div', { class: 'ln-karte ln-pause-karte' },             // alle Knöpfe auf einer schönen Tafel
        L.knopf('▶', 'Seguir jugando', weiter, 'ln-haupt ln-breit ln-glanz'),
        L.knopf('🔄', 'Empezar de nuevo', function () { S.nochmal(cfg); }, 'ln-gruen ln-breit'),
        h('div', { class: 'ln-pause-reihe' },
          L.knopf(K.an ? '🔊' : '🔇', K.an ? 'Sonido activado' : 'Sonido desactivado', function () { D.set.ton = !D.set.ton; S.tonSetzen(); S.speichere(); pauseSeite.remove(); R.pause = false; pausieren(); }, 'ln-breit'),
          L.knopf('🏠', 'Inicio', function () { stopp(); S.startseite(); }, 'ln-breit'))));
    for (var i = 0; i < spalte.children.length; i++) spalte.children[i].style.setProperty('--i', i);
    pauseSeite = h('div', { class: 'ln-seite ln-durch' }, spalte);
    W.appendChild(pauseSeite);
  }
  function weiter() {
    if (pauseSeite) { pauseSeite.remove(); pauseSeite = null; }
    R.pause = false; letzt = performance.now(); K.musik(true, (TONART[cfg.thema] || 0));
  }
  R.pausieren = pausieren; R.weiter = weiter;
  R.zurueck = function () { if (R.fertig) return false; if (R.pause) { weiter(); return true; } pausieren(); return true; };

  /* ---- Bildschleife ---- */
  // Hinter den Menüs reicht eine geringere Auflösung (spart Akku); im Spiel wieder volle Schärfe
  if (M.prMax && !cfg.sim) {
    var prSoll = vorschau ? Math.min(M.prMax, 1.25) : M.prMax;
    if (M.renderer.getPixelRatio() !== prSoll) { M.renderer.setPixelRatio(prSoll); M.groesse(); }
  }
  var letzt = performance.now(), raf = 0, fpsN = 0, fpsT = 0, pr = M.renderer.getPixelRatio(), prMax = pr, hudT = 0, pruefT = 0;
  /* Akku-Schonung (12.12.2026): 60 Bilder pro Sekunde nur beim echten Spielen; der Hintergrund hinter den Menüs läuft mit 30,
     in der Pause und wenn das Spiel gar nicht zu sehen ist, wird gar nicht gezeichnet. So bleibt das Handy kühler. */
  var akkuT = 0;
  function akkuRuhe(jetzt) {
    var fps = vorschau ? 30 : 60;
    if (akkuT && jetzt - akkuT < 1000 / fps - 4) return true;
    akkuT = jetzt; return false;
  }
  function bild(jetzt) {
    raf = requestAnimationFrame(bild);
    /* Spiel nicht mehr zu sehen (z. B. in der App in einen anderen Bereich gewechselt): Runde anhalten, Musik aus –
       beim Zurückkommen steht die Pause mit „▶ Weiterspielen“ da */
    if (!W.isConnected && !vorschau && R.laeuft && !R.pause && !R.fertig) pausieren();
    if (R.pause || document.hidden || !W.isConnected) { letzt = jetzt; return; }
    if (akkuRuhe(jetzt)) return;
    var dt = Math.min(0.05, Math.max(0.001, (jetzt - letzt) / 1000)); letzt = jetzt;
    tick(dt, true);
  }
  /* Simulation ohne Bild (für die Balance-Prüfung): n Schritte zu je 1/30 s */
  R.sim = function (sek) {
    var n = Math.round(sek * 30);
    for (var i = 0; i < n && !R.fertig; i++) tick(1 / 30, false);
    return R.stand();
  };
  function tick(dt, zeichnen) {
    laufzeit += dt;
    // Zeit
    if (cfg.zeit) {
      if (!ist('stopp')) zeit -= dt;
      var sek = Math.ceil(zeit);
      if (sek <= 10 && sek !== tickAlt && sek >= 0) { tickAlt = sek; K.tick(); }
      if (zeit <= 0) { zeit = 0; if (zeichnen) { anzeige(); meldung('⏱ ¡Se acabó el tiempo!', null, '#ffd54a'); } ende('zeit'); return; }
    }
    // Eingabe → Bewegung
    var tempoF = (1 + AW('tempo')) * (buffs.blitz > 0 ? 1.6 : 1) * (ist('feuer') ? 1.15 : 1) * (wz === 'turbo' ? 1.55 : wz === 'eis' ? 1.12 : 1);
    spieler.forEach(function (sp) {
      var lo = sp.loch;
      if (sp.schutz > 0) sp.schutz -= dt;
      if (sp.wartet > 0) { sp.wartet -= dt; if (sp.wartet <= 0) wiederkommen(sp); return; }
      var st = sp.ki && (!sp.istDu || cfg.autopilot) ? sp.ki.steuer(dt) : sp.istDu ? eingabe() : { x: 0, z: 0 };
      if (sp.istDu && !bewegt && (st.x || st.z)) { bewegt = true; tipp.style.opacity = '0'; setTimeout(function () { tipp.remove(); }, 600); }
      var v = (4 + 2.2 * lo.rSicht) * (sp.istDu ? tempoF : 0.97);
      var griff = sp.istDu && wz === 'eis' ? 1.5 : 9;          // 🧊 Glatteis: das Loch kommt nur langsam in Fahrt und rutscht nach
      sp.vx += (st.x * v - sp.vx) * Math.min(1, dt * griff); sp.vz += (st.z * v - sp.vz) * Math.min(1, dt * griff);
      lo.vx = sp.vx; lo.vz = sp.vz;
      var rand = lo.rSicht * 0.3;
      lo.x = Math.max(-B / 2 + rand, Math.min(B / 2 - rand, lo.x + sp.vx * dt));
      lo.z = Math.max(-T2 / 2 + rand, Math.min(T2 / 2 - rand, lo.z + sp.vz * dt));
      // wachsen (weich)
      var soll = rVon(sp) * (sp.istDu ? megaF : 1);
      lo.rSicht += (soll - lo.rSicht) * Math.min(1, dt * 3.5); lo.r = lo.rSicht;
      lo.sog = sp.istDu ? (1 + AW('sog')) * (buffs.magnet > 0 ? 2.4 : wz === 'magnet' ? 2.1 : 1) * (ist('feuer') ? 2 : 1) : 1;
    });
    if (sause) sause.schritt(dt);
    if (ring) ring.schritt(dt);
    if (art) art.schritt(dt);
    if (ueberraschung) ueberraschungSchritt(dt);
    if (wz) wuerzeSchritt(dt);
    if (verkehr.length) verkehrSchritt(dt * (wz === 'turbo' ? 1.6 : 1));
    if (!cfg.sim && !vorschau) { zittern(boss, bossPasstGesagt && !bossWeg); zittern(mini, miniPasst && !miniWeg); neinSchritt(); }
    if (abendAn) M.abendrot((1 - zeit / gesamtZeit - 0.5) / 0.45);   // 🌅 ab der Hälfte der Zeit wird der Himmel langsam golden-rosa
    if (duell && !wettlauf) lochGegenLoch();        // 🏁 im Wettlauf frisst jeder nur für sich
    buffs.magnet = Math.max(0, buffs.magnet - dt); buffs.blitz = Math.max(0, buffs.blitz - dt);
    // Extras
    if (!vorschau && !cfg.ohneExtras) naechstesExtra -= dt;
    if (naechstesExtra <= 0) { naechstesExtra = Math.max(12, 24 - 30 * AW('glueck')) * (0.75 + rnd() * 0.5); extraSetzen(); }
    extras.forEach(function (o) { if (o.zustand === 0 && o.weg && laufzeit > o.weg) M.ruhe(o); });
    futterVorrat.forEach(function (o) { if (o.zustand === 0 && o.weg && laufzeit > o.weg) M.ruhe(o); });
    if (schatzSuche && schatzSuche.o.zustand === 4) schatzSuche = null;     // nur wenn die Truhe wirklich weg ist
    // Physik + Kamera + Bild
    M.schritt(dt, 12 * du.loch.rSicht + 10);
    // Zeitpunkte merken (für die Balance-Prüfung)
    var pz = gegessenF / M.gesamtFlaeche;
    fMax = Math.max(fMax, fortschritt());
    L.STERNE.forEach(function (s, i) { if (fMax >= s && R.marken['s' + (i + 1)] == null) R.marken['s' + (i + 1)] = Math.round(laufzeit); });
    if (pz >= 0.5 && R.marken.halb == null) R.marken.halb = Math.round(laufzeit);
    if (boss && R.marken.bossPasst == null && du.loch.rSicht * 2 * 0.97 > boss.minBreite) R.marken.bossPasst = Math.round(laufzeit);
    if (bossWeg && R.marken.boss == null) R.marken.boss = Math.round(laufzeit);
    if (cfg.modus === 'endlos' && cfg.endeBei && pz >= cfg.endeBei) { meldung('🌍 ¡Mundo devorado!', 'Seguimos …', '#ffd54a'); ende('voll'); return; }
    if (cfg.zeit && !duell && pz >= 0.97 && !(ring && ring.haeltOffen())) { meldung('🎉 ¡Te lo comiste todo!', ring ? welt.ring.symbol + ' ' + welt.ring.name + ' – ¡también lo lograste! El tiempo restante da monedas extra' : 'El tiempo restante da monedas extra', '#ffd54a'); K.fanfare(); ende('leer'); return; }
    if (!zeichnen) { if (!R.ganzLeer && M.restWert < 0.02 * M.gesamtWert) R.ganzLeer = laufzeit; return; }
    if (vorschau) {
      // Hintergrund: etwas weiter weg, und nach einer Weile kommt eine neue Welt.
      // Das Loch steht dabei genau im freien Fleck der Seite (Element mit .ln-kamziel), sonst in der Mitte.
      var zEl = S._kamZielEl;
      if (zEl && zEl.isConnected) {
        var zr = zEl.getBoundingClientRect(), wr = W.getBoundingClientRect();
        M.kamZielY = zr.height > 0 && wr.height > 0 ? Math.max(0.14, Math.min(0.85, (zr.top + zr.height * 0.5 - wr.top) / wr.height)) : null;
      } else M.kamZielY = null;
      if (M.kamZielY == null) M.kamVersatz = (M.kamVersatz || 0) + ((S._kamVersatz || 0) - (M.kamVersatz || 0)) * Math.min(1, dt * 2);
      M.kameraFolgen(du.loch, dt, cfg.zoom || 1.2); M.rendern();
      if ((pz > 0.8 || laufzeit > 95) && R.onFertig && !R.fertig) { R.fertig = true; R.onFertig(); }
      return;
    }
    if (!(sause && sause.kamera(dt)) && !(ring && ring.kamera(dt))) M.kameraFolgen(du.loch, dt);
    M.rendern();
    // Anzeige (nicht jedes Bild)
    hudT -= dt; if (hudT <= 0) { hudT = 0.1; anzeige(); }
    nebenAnzeigen();
    // Bildrate beobachten und Qualität anpassen
    fpsN++; fpsT += dt; pruefT += dt;
    if (fpsT >= 2) {
      var fps = fpsN / fpsT; fpsN = 0; fpsT = 0; R.fps = fps;
      if (fps < 42 && pr > 1) { pr = Math.max(1, pr - 0.25); M.renderer.setPixelRatio(pr); M.groesse(); }
      else if (fps < 38) M.lodSchwelle = Math.min(0.3, (M.lodSchwelle || 0.075) * 1.4);
      else if (fps > 57 && pr < prMax) { pr = Math.min(prMax, pr + 0.25); M.renderer.setPixelRatio(pr); M.groesse(); }
    }
    if (pruefT > 0.5) { pruefT = 0; zuGrossTipp(); }
  }

  function zuGrossTipp() {
    var l = du.loch, gefunden = null;
    for (var i = 0; i < M.aktiv.length; i++) { var o = M.aktiv[i]; if (o.art === 'fest' && o.zustand === 2 && Math.hypot(o.x - l.x, o.z - l.z) < l.rSicht + o.rad * 0.6) { gefunden = o; break; } }
    if (!gefunden) return;
    if (!nein && laufzeit - neinT > 2.5 && (gefunden !== neinZuletzt || laufzeit - neinT > 4)) {     // schüttelt sich (nicht dauernd, nicht dauernd dasselbe)
      nein = { o: gefunden, bis: laufzeit + 0.7 }; neinZuletzt = gefunden; neinT = laufzeit;
      plus(gefunden.x, (gefunden.h || 1) * 1.05, gefunden.z, '💪 ¡Muy grande!', false);
    }
    if (laufzeit - tippZuGross >= 25) { tippZuGross = laufzeit; meldung('💪 ¡Aún es muy grande!', 'Come más cosas pequeñas y luego cabrá.'); }
  }

  function anzeige() {
    var r = du.loch.rSicht, proz = Math.min(1, gegessenF / M.gesamtFlaeche);
    var st = Math.log(Math.min(r, rVon(du) * 1.02) / r0) / Math.log(1.25), stufe = Math.floor(st) + 1, frac = st - Math.floor(st);
    if (stufe > stufeAlt) { stufeAlt = stufe; K.stufe(); K.vibriere(20); meldung('¡Más grande! 🎉', 'Tamaño ' + stufe); }
    groesseI.style.width = Math.round(frac * 100) + '%';
    infoL.textContent = '🕳️ Tamaño ' + stufe + ' · ' + L.meter(r);
    if (sause) {
      infoR.textContent = sause.info();
    } else if (stadtModus) {
      var fs = ring.balken();
      balkenFuell.style.width = 'calc(' + (fs * 100).toFixed(1) + '% - 4px)';
      marken[0].classList.toggle('ln-an', fs >= 1);
      infoR.textContent = '💥 ' + ring.durchbrueche() + ' · 🍽️ ' + L.zahl(du.gefressen);
    } else if (!duell) {
      var eigen = !!(art && art.balken);      // 🧭 Spielart mit eigenem Balken (Aufräumer, Sammel-Jagd) – meldet ihre Sterne selbst
      var fa = eigen ? art.balken() : 0, f = Math.max(fMax, fortschritt());
      balkenFuell.style.width = 'calc(' + ((eigen ? fa : f) * 100).toFixed(1) + '% - 4px)';
      if (eigen) { art.marken.forEach(function (s, i) { marken[i].classList.toggle('ln-an', fa >= s); }); marken[2].classList.toggle('ln-an', fa >= 1); }
      else { L.STERNE.forEach(function (s, i) { marken[i].classList.toggle('ln-an', f >= s); }); marken[2].classList.toggle('ln-an', bossWeg); }
      var n = eigen ? 0 : sterneJetzt();
      if (n > sterneAlt) {
        sterneAlt = n; K.sternPling(n - 1); if (n === 2) K.trara(false);
        if (!bossWeg || n < 3) { meldung('⭐'.repeat(n), n === 3 ? '¡Todas las estrellas!' : '¡Estrella conseguida!', '#ffd54a'); L.feuerwerk(W, { raketen: n + 1, dauer: 0.9 }); }
      }
      if (mini && !miniPasst && !miniWeg && mini.minBreite < 2 * du.loch.rSicht * 0.97) {
        miniPasst = true; miniTag.textContent = parade ? '🎪 ¡Ahora!' : '🏅 ¡Ahora!';
        if (!parade) meldung('🏅 ¡Reto!', miniName() + ' ¡ya cabe!', '#7ee08a');
        else if (riesenN === 0) meldung('🎪 ¡Ya cabe el primer gigante!', '¡Sigue la flecha verde!', '#7ee08a');
      }
      if (f >= 1 && !bossPasstGesagt && boss && !bossWeg) { bossPasstGesagt = true; K.stufe(); meldung('👑 ¡Ya cabe ' + (boss.typ.boss || 'el objeto gigante') + '!', '¡Sigue la flecha amarilla!', '#ffd54a'); }
      infoR.textContent = art && art.info ? art.info() : schatz ? '🪙 ' + L.zahl(goldTaler) : '🍽️ ' + L.zahl(du.gefressen);
    } else {
      var reihe = rangfolge();
      var platz = reihe.indexOf(du) + 1;
      infoR.textContent = '🏆 Puesto ' + platz;
      rangEl.innerHTML = '';
      reihe.slice(0, 4).forEach(function (sp, i) { rangEl.appendChild(h('div', { class: sp.istDu ? 'ln-du' : '', text: (i + 1) + '. ' + (sp.istDu ? S.lochName() : sp.name) + ' ' + L.meter(groesseVon(sp)) })); });
      if (platz > 4) rangEl.appendChild(h('div', { class: 'ln-du', text: platz + '. ' + S.lochName() + ' ' + L.meter(groesseVon(du)) }));
    }
    if (cfg.zeit) {
      var s = Math.max(0, Math.ceil(zeit)); zeitEl.textContent = '⏱ ' + Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2);
      zeitEl.classList.toggle('ln-knapp', s <= 10);
    } else zeitEl.textContent = cfg.modus === 'endlos' ? '♾️ ' + Math.floor(proz * 100) + '%' : '';
    var bt = [];
    if (aktivE) bt.push(EREIGNIS[aktivE.key].sym + ' ' + Math.max(0, Math.ceil(aktivE.bis - laufzeit)));
    if (buffs.magnet > 0) bt.push('🧲 ' + Math.ceil(buffs.magnet));
    if (buffs.blitz > 0) bt.push('⚡ ' + Math.ceil(buffs.blitz));
    buffEl.innerHTML = ''; bt.forEach(function (t) { buffEl.appendChild(h('span', { text: t })); });
    if (laufzeit - serieT > 1.2 && serieEl.textContent) serieEl.textContent = '';
    if (weiterWelt) weiterWelt.style.display = bossWeg || proz >= 0.5 ? '' : 'none';
  }

  function nebenAnzeigen() {
    var rc = W.getBoundingClientRect(), bw = rc.width, bh = rc.height;
    if (ersterTag) ersterSchritt(bw, bh);
    // Namensschilder
    spieler.forEach(function (sp, i) {
      var n = namen[i]; if (!n.isConnected) return;
      if (sp.wartet > 0 || !sp.loch.aktiv) { n.style.display = 'none'; return; }
      var p = M.aufSchirm(sp.loch.x, 0, sp.loch.z - sp.loch.rSicht * 1.05);
      if (!p.vorne || p.x < -50 || p.y < -20 || p.x > bw + 50 || p.y > bh + 20) { n.style.display = 'none'; return; }
      n.style.display = ''; n.style.left = p.x + 'px'; n.style.top = (p.y - 4) + 'px';
      var txt = (sp.schutz > 0 ? '🛡️ ' : '') + (sp.istDu ? '⬇ ' + S.lochName() : sp.name); if (n.textContent !== txt) n.textContent = txt;
      if (sp.istDu && !duell) n.style.display = laufzeit < 6 ? '' : 'none';
    });
    // Schild über dem Helferlein
    if (helfer && helfer.loch.aktiv) {
      var hp = M.aufSchirm(helfer.loch.x, 0, helfer.loch.z - helfer.loch.rSicht * 1.05);
      if (hp.vorne && hp.x > -50 && hp.y > -20 && hp.x < bw + 50 && hp.y < bh + 20) { helferTag.style.display = ''; helferTag.style.left = hp.x + 'px'; helferTag.style.top = (hp.y - 4) + 'px'; }
      else helferTag.style.display = 'none';
    } else if (helferTag.style.display !== 'none') helferTag.style.display = 'none';
    // Pfeil zum Riesen-Ding
    if (boss && boss.zustand !== 4 && !duell && !(parade && mini && !miniWeg && !bossPasstGesagt)) richtung(boss, pfeil, kroneEl);
    else if (pfeil.style.display !== 'none' || kroneEl.style.display !== 'none') { pfeil.style.display = 'none'; kroneEl.style.display = 'none'; }
    if (sause) sause.neben(bw, bh, richtung);           // 🎉 Pfeil zum nächsten Turm / Riesen
    // Pfeil zur Schatztruhe (Schatzsuche)
    if (schatzSuche) richtung(schatzSuche.o, pfeilS, truheTag);
    else if (pfeilS.style.display !== 'none' || truheTag.style.display !== 'none') { pfeilS.style.display = 'none'; truheTag.style.display = 'none'; }
    // 🏅 Zwischenriese: Schild immer, wenn er zu sehen ist – Pfeil erst, wenn er passt
    if (mini) {
      if (!miniWeg && (mini.zustand === 0 || mini.zustand === 2 || (parade && mini.zustand === 1))) {
        if ((miniPasst || parade) && !(boss && bossPasstGesagt && !bossWeg)) richtung(mini, pfeilM, miniTag);
        else {
          pfeilM.style.display = 'none';
          var mq = M.aufSchirm(mini.x, (mini.h || 1) * 1.02, mini.z);
          if (mq.vorne && mq.x > 30 && mq.y > 90 && mq.x < bw - 30 && mq.y < bh - 30) { miniTag.style.display = ''; miniTag.style.left = mq.x + 'px'; miniTag.style.top = (mq.y - 6) + 'px'; }
          else miniTag.style.display = 'none';
        }
      } else if (pfeilM.style.display !== 'none' || miniTag.style.display !== 'none') { pfeilM.style.display = 'none'; miniTag.style.display = 'none'; }
    }
    function richtung(o, pfeilEl, tagEl) {
      var q = M.aufSchirm(o.x, (o.h || 1) * 0.6, o.z), drin = q.vorne && q.x > 30 && q.y > 90 && q.x < bw - 30 && q.y < bh - 30;
      if (drin) {
        pfeilEl.style.display = 'none';
        var oben = M.aufSchirm(o.x, (o.h || 1) * 1.02, o.z);
        tagEl.style.display = ''; tagEl.style.left = oben.x + 'px'; tagEl.style.top = (oben.y - 6) + 'px';
      } else {
        tagEl.style.display = 'none';
        // Pfeil am Bildrand, aber unterhalb der Anzeige oben
        var oben0 = 120, unten0 = bh - 50, cx = bw / 2, cy = (oben0 + unten0) / 2, dx = q.x - cx, dy = q.y - cy; if (!q.vorne) { dx = -dx; dy = -dy; }
        var mx = bw / 2 - 58, my = (unten0 - oben0) / 2 - 14, f = Math.min(mx / Math.max(1, Math.abs(dx)), my / Math.max(1, Math.abs(dy)));
        pfeilEl.style.display = 'block'; pfeilEl.style.left = (cx + dx * f) + 'px'; pfeilEl.style.top = (cy + dy * f) + 'px';
        pfeilEl.firstChild.style.transform = 'rotate(' + (Math.atan2(dy, dx) * 180 / PI + 90) + 'deg) translate(-50%, -38px)';
      }
    }
  }

  /* ---- Ende ---- */
  function ende(grund) {
    if (R.fertig) return;
    R.fertig = true; R.laeuft = false; cancelAnimationFrame(raf);
    K.musik(false);
    fMax = Math.max(fMax, fortschritt());
    var proz = Math.min(1, gegessenF / M.gesamtFlaeche), sterne = sterneJetzt();
    var reihe = rangfolge();
    var erg = {
      modus: cfg.modus, cfg: cfg, grund: grund, prozent: proz, sterne: art && art.sterne ? art.sterne() : duell ? 0 : sterne, spielart: art ? art.ergebnis() : null, punkte: Math.round(du.punkte), restZeit: grund === 'leer' ? Math.ceil(zeit) : 0,
      gefressen: du.gefressen, beute: beute, sorte: sorte, boss: bossWeg, bossName: boss ? boss.typ.boss : null,
      groesse: du.loch.rSicht, sternExtras: sternExtras, serie: besteSerie, hochhaeuser: hochhaeuser, laufzeit: laufzeit,
      platz: duell ? reihe.indexOf(du) + 1 : 0, rangliste: duell ? reihe.map(function (s) { return { name: s.istDu ? S.lochName() : s.name, groesse: groesseVon(s), du: s.istDu }; }) : null,
      goldTaler: goldTaler, aufgaben: aufgabenN, geschenke: geschenkeN, schatzFund: sucheGefunden, mutprobe: miniWeg && !parade, riesen: riesenN + (parade && bossWeg ? 1 : 0),
      liebling: liebling ? { sym: liebling.sym, name: liebling.name, n: liebN } : null,
      groesstes: groesstO ? groesstO.key : null, hicks: hicksN,
      sause: sause ? sause.ergebnis() : null,
      ring: ring ? ring.ergebnis() : null
    };
    R.ergebnis = erg;
    if (cfg.sim) { aufraeumen(); return; }
    setTimeout(function () { aufraeumen(); S.rundeEnde(erg); }, grund === 'zeit' || grund === 'leer' || grund === 'voll' ? 1500 : 0);
  }
  function groesseVon(sp) { return sp.wartet > 0 ? sp.basis : sp.loch.rSicht; }
  function rangfolge() { return spieler.slice().sort(function (a, b) { return groesseVon(b) - groesseVon(a); }); }
  function aufraeumen() {
    el.removeEventListener('pointerdown', runter); el.removeEventListener('pointermove', zug);
    el.removeEventListener('pointerup', hoch); el.removeEventListener('pointercancel', hoch);
    window.removeEventListener('keydown', tasteRunter); window.removeEventListener('keyup', tasteHoch);
    document.removeEventListener('visibilitychange', sichtWeg);
    ui.remove(); if (pauseSeite) pauseSeite.remove();
    if (sause) sause.weg();
    if (ring) ring.weg();
    if (lampe) { M.szene.remove(lampe); M.szene.remove(lampeZiel); lampe.dispose(); lampe = null; }
    M.schwereF = 1;
    M.onGefressen = null;
  }
  function stopp() {
    cancelAnimationFrame(raf); if (R._weg) return; R._weg = true;
    if (!R.fertig && !vorschau && !cfg.sim && S.teilGutschrift) S.teilGutschrift(beute, goldTaler);   // mittendrin aufgehört
    R.fertig = true; if (!vorschau) K.musik(false); aufraeumen();
  }
  R.stopp = stopp; R.ende = ende;

  /* ---- Test-Hilfen ---- */
  R.stand = function () { return { r: du.loch.rSicht, proz: gegessenF / M.gesamtFlaeche, zeit: zeit, laufzeit: laufzeit, fps: R.fps, gefressen: du.gefressen, boss: bossWeg, platz: duell ? rangfolge().indexOf(du) + 1 : 0 }; };
  R.du = du; R.spieler = spieler;
  /* nur zum Ausprobieren (Testseite): Überraschungen sofort auslösen */
  R._test = { ereignis: function (k) { if (aktivE) ereignisEnde(); ereignisStart(k); }, aufgabe: function () { aufg = null; aufgAus = 0; neueAufgabe(); return aufg && aufg.name; },
    geschenk: function () { naechstesGeschenk = laufzeit; }, auspacken: geschenkAuspacken, aufgabeFertig: function () { if (aufg) aufgabeGeschafft(); },
    suche: function () { if (truheX) { schatzSuche = null; sucheUm = laufzeit; } return !!truheX; },
    verkehr: function () { return verkehr.map(function (v) { return { key: v.o.typ.key, x: v.o.x, z: v.o.z, r: v.r, dx: v.dx, dz: v.dz, kreis: !!v.kreis, strecke: v.kreis ? 0 : v.bis - v.von }; }); },
    mini: function () { return mini ? { key: mini.typ.key, name: miniName(), breite: mini.minBreite, x: mini.x, z: mini.z, passt: miniPasst, weg: miniWeg, r: du.loch.rSicht } : null; } };

  /* ---- los ---- */
  M._kamF = false; M.kameraFolgen(du.loch, 1, vorschau ? (cfg.zoom || 1.2) : 1);
  M.lodSchwelle = 0.075;
  R.marken = {};
  R.laeuft = true; letzt = performance.now();
  if (cfg.sim) return R;
  raf = requestAnimationFrame(bild);
  if (vorschau) { M.rendern(); return R; }
  K.musik(true, (TONART[cfg.thema] || 0));
  anzeige();
  if (cfg.ansage) meldung(cfg.ansage[0], cfg.ansage[1]);
  if (art) {    // 🧭 großes Schild für die Spielart (statt Würze), danach ein kleines Schildchen unter der Uhr
    var ad = art.def, at = art.start ? art.start() : [ad.name, ad.text];
    var aSchild = h('div', { class: 'ln-wuerze-schild ln-art-schild' }, h('span', { class: 'ln-ws-sym', text: ad.sym }),
      h('span', {}, h('small', { text: '🧭 Modo de juego' }), h('b', { text: at[0] }), h('em', { text: at[1] })));
    ui.appendChild(aSchild); K.zauber && K.zauber();
    setTimeout(function () { aSchild.classList.add('ln-weg'); setTimeout(function () { aSchild.remove(); }, 420); }, 3600);
    if (!wettlauf) ui.appendChild(h('div', { class: 'ln-wuerze-chip ln-art-chip', text: art.chip ? art.chip() : ad.sym + ' ' + ad.name }));   // im Wettlauf steht dort die Rangliste
  } else if (wz) {     // 🌶️ großes Schild für die Würze, danach ein kleines Schildchen unter der Uhr
    var wd = L.WUERZEN[wz];
    var schild = h('div', { class: 'ln-wuerze-schild' }, h('span', { class: 'ln-ws-sym', text: wd.sym }),
      h('span', {}, h('small', { text: '🌶️ Toque picante del nivel' }), h('b', { text: wd.name }), h('em', { text: wd.text })));
    ui.appendChild(schild); K.zauber && K.zauber();
    setTimeout(function () { schild.classList.add('ln-weg'); setTimeout(function () { schild.remove(); }, 420); }, 3600);
    ui.appendChild(h('div', { class: 'ln-wuerze-chip', text: wd.sym + ' ' + wd.name }));
  }
  if (liebling) setTimeout(function () { if (!R.fertig && R.laeuft) meldung('💛 ' + liebling.sym + ' ' + liebling.name, 'Comida favorita: ¡cuenta doble!', '#ff9ad5'); }, wz || art ? 4200 : cfg.ansage ? 2600 : 900);
  return R;
};
})();
/* 🕳️ Loch Nimmersatt – Teil 9: Menüs, Level-Karte, Ausbau, Abzeichen, Ende-Bildschirm
   (die Loch-Werkstatt steckt in loch-werkstatt.js) */
(function () {
'use strict';
var L = window.LochTeile, h = L.h;

/* ---------- Level-Folge: immer wieder alle Welten, jede Runde etwas größer + andere Stimmung ---------- */
var STIMM = ['sommer', 'herbst', 'nacht', 'winter'];
var STIMM_NAME = { sommer: '☀️ Verano', herbst: '🍂 Otoño', nacht: '🌙 Noche', winter: '❄️ Invierno', weltall: '🌌 Espacio', zimmer: '🌤️ Día', schatz: '✨ Cueva del tesoro' };
L.levelCfg = function (n) {
  var reihe = L.THEMEN_REIHE, idx = (n - 1) % reihe.length, runde = Math.floor((n - 1) / reihe.length);
  var thema = reihe[idx], th = L.THEMEN[thema];
  var stimmung = th.stimmungen ? th.stimmungen[(n + runde) % th.stimmungen.length] : (runde === 0 ? 'sommer' : STIMM[(n + runde) % 4]);
  if (th.stimmungen && runde === 0) stimmung = th.stimmungen[0];
  var gabel = L.spielartenFuer ? L.spielartenFuer(n) : null;              // 🧭 Weggabelung: hier sucht man sich eine Spielart aus (dann ohne Würze)
  var wz = !gabel && L.wuerzeFuer ? L.wuerzeFuer(n, thema) : null;
  if (wz === 'nacht') stimmung = 'nacht';                                 // 🔦 Taschenlampen-Nacht: die Welt ist nachts
  return { modus: 'abenteuer', level: n, thema: thema, seed: n * 7919 + 13, stimmung: stimmung, stufe: Math.min(3, runde), zeit: th.zeit, wuerze: wz, gabel: gabel };
};
/* dieselbe Level-Einstellung, aber als Spielart gespielt */
L.levelArtCfg = function (n, art) {
  var c = L.levelCfg(n); c.spielart = art;
  if (art === 'wettlauf') c.botStaerke = 0.15;
  if (art === 'aufraeumer') c.wuerze = 'regen';
  if (art === 'sammeln') c.zeit = Math.round(c.zeit * 0.65 / 5) * 5;      // 🎯 kürzer: man schafft nicht alles – also gezielt sammeln
  return c;
};
L.STIMM_NAME = STIMM_NAME;

/* ⬆️ Die Ausbau-Liste (endlos, wie bei Idle-Spielen) steht in loch-ausbau.js */
function st(D) { return D.stat; }
/* Platzierung je Sprache richtig: „2. Platz“, „2nd place“, „2.º puesto“ */
function platzText(n) {
  var l = document.documentElement.lang;
  if (l === 'en') return n + ((n % 100 > 10 && n % 100 < 14) ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] || 'th')) + ' place';
  if (l === 'es') return n + '.º puesto';
  return n + '. Platz';
}
L.platzText = platzText;
L.ABZEICHEN = [
  { id: 'erst', sym: '🍒', name: 'Primer bocado', text: 'Superaste el nivel 1', ok: function (D) { return D.level > 1; } },
  { id: 'drei', sym: '⭐', name: 'Tres estrellas', text: 'Un nivel con 3 estrellas', ok: function (D) { return Object.keys(D.sterne).some(function (k) { return D.sterne[k] >= 3; }); } },
  { id: 'boss', sym: '👑', name: 'Comegigantes', text: 'Devoraste un objeto gigante', ok: function (D) { return st(D).bosse >= 1; } },
  { id: 'bosse', sym: '🏆', name: 'Coleccionista de jefes', text: 'Devoraste los ' + L.THEMEN_REIHE.length + ' gigantes', ok: function (D) { var b = st(D).bossTypen || {}; return L.THEMEN_REIHE.every(function (k) { return b[k]; }); } },
  { id: 'mond', sym: '🚀', name: 'Viajero lunar', text: 'Devoraste el cohete gigante', ok: function (D) { return !!(st(D).bossTypen || {}).weltraum; } },
  { id: 'weihnacht', sym: '🎄', name: 'Milagro navideño', text: 'Devoraste el árbol de Navidad gigante', ok: function (D) { return !!(st(D).bossTypen || {}).weihnacht; } },
  { id: 'spielplatz', sym: '🛝', name: 'Héroe del parque', text: 'Devoraste la torre de escalada gigante', ok: function (D) { return !!(st(D).bossTypen || {}).spielplatz; } },
  { id: 'supermarkt', sym: '🛒', name: 'Rey de las compras', text: 'Devoraste el carrito gigante', ok: function (D) { return !!(st(D).bossTypen || {}).supermarkt; } },
  { id: 'bahnhof', sym: '🚂', name: 'Tragalocomotoras', text: 'Devoraste la locomotora gigante', ok: function (D) { return !!(st(D).bossTypen || {}).bahnhof; } },
  { id: 'rummel', sym: '🎡', name: 'Héroe de la feria', text: 'Devoraste la noria', ok: function (D) { return !!(st(D).bossTypen || {}).rummel; } },
  { id: 'pups', sym: '💨', name: 'Rey de las pedorretas', text: 'Devoraste 5 cojines de pedos', ok: function (D) { return ((D.album || {}).pupskissen || 0) >= 5; } },
  { id: 'parade', sym: '🎪', name: 'Estrella del desfile', text: 'Devoraste todos los gigantes del desfile', ok: function (D) { return (st(D).paradeBest || 0) >= (L.PARADE_RIESEN || []).length; } },
  { id: 'schatz', sym: '💎', name: 'Cazatesoros', text: 'Superaste 3 niveles extra', ok: function (D) { return Object.keys(D.schatz || {}).length >= 3; } },
  { id: 'spielzeug', sym: '🧩', name: 'Experto en ordenar', text: 'Recogiste 300 juguetes', ok: function (D) { return (st(D).sorte.spielzeug || 0) >= 300; } },
  { id: 'bau', sym: '🏗️', name: 'Jefe de obra', text: '100 cosas de la obra', ok: function (D) { return (st(D).sorte.bau || 0) >= 100; } },
  { id: 'obst', sym: '🍎', name: 'Ensalada de frutas', text: '200 frutas y verduras', ok: function (D) { return (st(D).sorte.obst || 0) >= 200; } },
  { id: 'suess', sym: '🍭', name: 'Goloso', text: '200 dulces', ok: function (D) { return (st(D).sorte.suess || 0) >= 200; } },
  { id: 'autos', sym: '🚗', name: 'Chatarrería', text: '50 vehículos', ok: function (D) { return (st(D).sorte.fahrzeug || 0) >= 50; } },
  { id: 'haus', sym: '🏠', name: 'Tragacasas', text: '25 casas', ok: function (D) { return (st(D).sorte.haus || 0) >= 25; } },
  { id: 'hoch', sym: '🏙️', name: 'Bocado rascacielos', text: 'Devoraste un edificio alto', ok: function (D) { return st(D).hochhaeuser >= 1; } },
  { id: 'baum', sym: '🌳', name: 'Glotón verde', text: '300 árboles, flores y más', ok: function (D) { return (st(D).sorte.baum || 0) >= 300; } },
  { id: 'serie', sym: '😋', name: 'Maestro glotón', text: 'Racha glotona ×50', ok: function (D) { return st(D).besteSerie >= 50; } },
  { id: 'duell', sym: '⚔️', name: 'Rey de los agujeros', text: 'Ganaste un duelo', ok: function (D) { return st(D).duellSiege >= 1; } },
  { id: 'duell5', sym: '🛡️', name: 'Invencible', text: 'Ganaste 5 duelos', ok: function (D) { return st(D).duellSiege >= 5; } },
  { id: 'endlos', sym: '♾️', name: 'Glotón', text: 'Ciudad sin fin: 2 cercas rotas en una partida', ok: function (D) { return st(D).endlosWelten >= 3; } },
  { id: 'durch', sym: '💥', name: 'Rompecercas', text: 'Rompiste tu primera cerca', ok: function (D) { return (st(D).durchbrueche || 0) >= 1; } },
  { id: 'mega', sym: '👑', name: 'Supertragón', text: 'Devoraste un megagigante', ok: function (D) { return (st(D).megaRiesen || 0) >= 1; } },
  { id: 'stadt5', sym: '🏙️', name: 'Comeciudades', text: 'Ciudad sin fin: 5 cercas rotas en una partida', ok: function (D) { return ((D.stadtRekord || {}).ringe || 0) >= 5; } },
  { id: 'abenteurer', sym: '🧭', name: 'Aventurero', text: 'Una estrella en los 4 modos de juego', ok: function (D) { var a = st(D).arten || {}; return ['wettlauf', 'aufraeumer', 'sammeln', 'riesenjagd'].every(function (k) { return a[k] && a[k].sterne >= 1; }); } },
  { id: 'wettlauf', sym: '🏁', name: 'El agujero más rápido', text: 'Ganaste una carrera', ok: function (D) { var a = (st(D).arten || {}).wettlauf; return !!a && a.sterne >= 3; } },
  { id: 'tausend', sym: '🔢', name: '1000 cosas', text: 'Comiste 1000 cosas en total', ok: function (D) { return st(D).gefressen >= 1000; } },
  { id: 'zehntausend', sym: '💯', name: '10 000 cosas', text: 'Comiste 10 000 cosas en total', ok: function (D) { return st(D).gefressen >= 10000; } },
  { id: 'tag', sym: '📅', name: 'Un bocado al día', text: '3 festines del día', ok: function (D) { return Object.keys(D.tage).length >= 3; } },
  { id: 'welten', sym: '🌍', name: 'Trotamundos', text: 'Llegaste al nivel 13', ok: function (D) { return D.level >= 13; } },
  { id: 'riese', sym: '🕳️', name: 'Agujero gigante', text: 'Un agujero de más de 50 m', ok: function (D) { return st(D).groesste >= 25; } },
  { id: 'extras', sym: '🍀', name: 'Afortunado', text: 'Juntaste 20 estrellas de la suerte', ok: function (D) { return st(D).sternExtras >= 20; } },
  { id: 'aufgaben', sym: '🎯', name: 'Héroe de misiones', text: 'Completaste 10 minimisiones', ok: function (D) { return (st(D).aufgaben || 0) >= 10; } },
  { id: 'geschenke', sym: '🎁', name: 'Fan de las sorpresas', text: 'Abriste 10 regalos', ok: function (D) { return (st(D).geschenke || 0) >= 10; } },
  { id: 'schick', sym: '🎨', name: 'Agujero elegante', text: 'Decoraste tu agujero', ok: function (D) { return !!(D.loch && (D.loch.muster !== 'einfach' || D.loch.deko !== 'keine' || D.loch.farbe !== 'schwarz')); } }
];

/* Emoji vorn vom Text trennen (für den Schriftzug mit Farbverlauf) */
function teile(t) { var m = /^(\S+)\s+(.*)$/.exec(t); return m && !/[A-Za-zÄÖÜäöü0-9]/.test(m[1]) ? [m[1], m[2]] : ['', t]; }

/* ---------- Seiten ---------- */
L.Seiten = function (S) {
  var D = S.daten, P = {};

  function talerPille() { return h('span', { class: 'ln-taler' }, h('span', { text: '🪙' }), h('span', { text: L.kurz(D.taler) })); }
  function stapeln(el) { var k = el.children; for (var i = 0; i < k.length; i++) k[i].style.setProperty('--i', i); return el; }
  /* fuss = Knöpfe, die fest unten am Bildschirm stehen (nie wegscrollen) – für die Seiten vor und nach einer Runde */
  function seite(kopfTitel, zurueck, inhalt, klasse, fuss) {
    var spalte = h('div', { class: 'ln-spalte ln-ein' + (fuss ? ' ln-mitfuss' : '') });
    if (kopfTitel) spalte.appendChild(h('div', { class: 'ln-kopf' }, zurueck ? L.knopf('←', 'Atrás', zurueck, 'ln-klein') : null, h('h2', { text: kopfTitel, class: kopfTitel.length > 11 ? 'ln-lang' : null }), talerPille()));
    (Array.isArray(inhalt) ? inhalt : [inhalt]).forEach(function (x) { if (x) spalte.appendChild(x); });
    if (fuss) spalte.appendChild(h('div', { class: 'ln-fuss' }, fuss));
    return h('div', { class: 'ln-seite' + (klasse ? ' ' + klasse : '') + (fuss ? ' ln-hatfuss' : '') }, stapeln(spalte));
  }
  P.seite = seite; P.talerPille = talerPille;
  /* Bausteine der Info-Seiten vor einer Runde: kompakt, damit alles auf einen Bildschirm passt */
  function minuten(zs) { return Math.floor(zs / 60) + ':' + ('0' + zs % 60).slice(-2) + ' min'; }
  function uhr(s) { s = Math.round(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function sauseGanz(art) { var g = ((S.SAUSE_ARTEN[art] || {}).ganz || '🎉|alles').split('|'); return { sym: g[0], name: g[1] }; }
  function regel(sym, inhalt) { return h('div', { class: 'ln-regel' }, h('span', { class: 'ln-sym', text: sym }), h('span', null, inhalt)); }
  function sternRegel(sym, nr, text) { return regel(sym, [h('b', { text: nr + '.ª estrella: ' }), text]); }
  function infoKopf(symbol, weltKlasse, name, chips, extra) {
    return h('div', { class: 'ln-karte ln-info-kopf ln-quer' },
      h('div', { class: 'ln-kreis ' + weltKlasse, text: symbol }),
      h('div', { class: 'ln-info-text' }, L.titel(name, null, name.length > 11 ? 'ln-tt-lang' : null), h('div', { class: 'ln-chips' }, chips), extra));
  }
  function soGehts(titel, kacheln) {
    return h('div', { class: 'ln-karte ln-eng ln-sogehts' }, h('h3', { text: titel }),
      h('div', { class: 'ln-regeln-raster' }, kacheln.filter(Boolean).map(function (k) { return h('div', { class: 'ln-mini' }, h('span', { class: 'ln-sym', text: k[0] }), h('span', { text: k[1] })); })));
  }
  function raster(karten) { return stapeln(h('div', { class: 'ln-info-raster ln-ein' }, karten)); }
  function losKnopf(sym, wort, fn) { return h('div', { class: 'ln-atmen' }, L.knopf(sym, wort, fn, 'ln-haupt ln-breit ln-glanz ln-spielen')); }
  function modus(klasse, sym, wort, klein, fn) {
    var b = h('button', { class: 'ln-modus ' + klasse, type: 'button' }, h('span', { class: 'ln-sym', text: sym }), h('span', null, wort, klein ? h('small', { text: klein }) : null));
    b.addEventListener('click', function () { L.Klang.klick(); fn(); });
    return b;
  }
  function dockK(klasse, sym, wort, fn, punkt) {
    var b = h('button', { class: 'ln-dockk ' + klasse, type: 'button' }, h('span', { class: 'ln-sym', text: sym }), punkt ? h('b', { class: 'ln-punkt', text: punkt }) : null, h('span', { text: wort }));
    b.addEventListener('click', function () { L.Klang.klick(); fn(); });
    return b;
  }
  function sternSumme() { var n = 0; Object.keys(D.sterne).forEach(function (k) { n += D.sterne[k]; }); return n; }
  function zaehleAbz() { return L.ABZEICHEN.filter(function (a) { return D.abz[a.id]; }).length; }
  function ausbauMoeglich() { return !!(L.ausbauMoeglich && L.ausbauMoeglich(D)); }

  /* ===== Startseite ===== */
  P.start = function () {
    var cfg = L.levelCfg(D.level), th = L.THEMEN[cfg.thema];
    var heute = S.heute(), tagDa = D.tage[heute] != null;
    var radK = null;
    if (L.Gluecksrad && L.radHeute(S)) {
      radK = h('button', { class: 'ln-rad-knopf', type: 'button', title: 'Gira una vez al día y gana monedas' }, h('span', { text: '🎡' }), h('b', { text: 'Ruleta' }));
      radK.addEventListener('click', function () { L.Klang.klick(); L.Gluecksrad(S, P); });
    }
    var oben = h('div', { class: 'ln-oberleiste' },
      S.opts.heim ? L.knopf('🏠', 'Todos los juegos', function () { S.opts.heim(); }, 'ln-klein') : h('span'), talerPille());
    var logo = h('div', { class: 'ln-start-oben' },
      h('div', { class: 'ln-logo' }, L.maskottchen(), L.titel('Agujero|Glotón'.split('|')[0], null, 'ln-tt1'), L.titel('Agujero|Glotón'.split('|')[1], 'pink', 'ln-tt2')),
      h('div', { class: 'ln-unterzeile', text: '¡Cómete todo: de una cereza a un rascacielos!' }));
    var spielen = h('button', { class: 'ln-knopf ln-haupt ln-spielen ln-glanz', type: 'button' },
      h('span', { class: 'ln-sym', text: '▶' }), h('span', { class: 'ln-wort' }, 'Jugar', h('small', { text: 'Nivel ' + D.level + ' · ' + th.name })), h('span', { class: 'ln-welt', text: th.symbol }));
    spielen.addEventListener('click', function () { L.Klang.klick(); P.levelInfo(D.level); });
    var modi = h('div', { class: 'ln-modi' },
      modus('ln-m-karte', '🗺️', 'Mapa de niveles', S.sauseNeu() ? '🎉 ¡Te espera la Gran Fiesta!' : S.schatzNeu() ? (S.istParade(S.schatzNeu()) ? '🎪 ¡El desfile te espera!' : '💎 ¡El tesoro te espera!') : Object.keys(D.sterne).length ? sternSumme() + ' ⭐ conseguidas' : 'todos los mundos', P.levels),
      modus('ln-m-duell', '⚔️', 'Duelo de agujeros', 'contra 5 agujeros traviesos', function () { S.spiele(S.duellCfg()); }),
      modus('ln-m-endlos' + (S.stadtOffen() ? '' : ' ln-zu'), '🏙️', 'Ciudad sin fin', !S.stadtOffen() ? '🔒 desde el nivel ' + (S.STADT_AB + 1) : D.stadtRekord && D.stadtRekord.groesse ? '🏆 Récord ' + L.meter(D.stadtRekord.groesse) : '¿Qué tan grande será?',
        function () { if (S.stadtOffen()) P.stadtInfo(); else S.toast('🔒 ¡Supera el nivel ' + S.STADT_AB + ' y se abrirá la Ciudad sin fin!'); }),
      modus('ln-m-tag', '📅', 'Festín del día', tagDa ? '✓ hoy: ' + L.zahl(D.tage[heute]) : 'nuevo cada día', function () { S.spiele(S.tagesCfg()); }));
    var dock = h('div', { class: 'ln-dock' },
      dockK('ln-d-looks', '🎨', 'Mi agujero', P.werkstatt, L.werkstattNeu && L.werkstattNeu(D) ? '!' : null),
      dockK('ln-d-ausbau', '⬆️', 'Mejoras', P.ausbau, ausbauMoeglich() ? '!' : null),
      dockK('ln-d-album', '📒', 'Stickers', P.album, D.albumNeu ? '+' + D.albumNeu : L.albumAbholbar && L.albumAbholbar(D) ? '🎁' : null),
      dockK('ln-d-abz', '🏅', 'Insignias', P.abzeichen, null),
      dockK('ln-d-einst', '⚙️', 'Opciones', P.einstellungen, null));
    var unten = stapeln(h('div', { class: 'ln-start-unten ln-ein' }, h('div', { class: 'ln-atmen' }, spielen), modi, dock));
    var spalte = h('div', { class: 'ln-spalte ln-startspalte' }, oben, logo, h('div', { class: 'ln-start-mitte ln-kamziel' }), unten);
    if (radK) spalte.appendChild(radK);
    var sparK = L.sparKnopf ? L.sparKnopf(S, P) : null;      // 🐷 Spardose (Ausbau) links oben
    if (sparK) spalte.appendChild(sparK);
    S.zeige(h('div', { class: 'ln-seite ln-start' }, spalte), 'start');
  };

  /* ===== Level-Start ===== */
  P.levelInfo = function (n) {
    var cfg = L.levelCfg(n), th = L.THEMEN[cfg.thema], bossT = L.TYPEN[th.boss];
    var beste = D.sterne[n] || 0, zs = Math.round((cfg.zeit + L.ausbauWert(D, 'zeit')) * (L.stufeVon ? L.stufeVon(D).zeitF : 1));   // so viel Zeit, wie man wirklich hat (Spielstufe mit drin)
    var kopf = infoKopf(th.symbol, 'ln-w-' + cfg.thema, th.name,
      [h('span', { text: STIMM_NAME[cfg.stimmung] }), h('span', { text: '⏱ ' + minuten(zs) }), cfg.stufe ? h('span', { text: '📐 mundo más grande' }) : null],
      h('div', { class: 'ln-rekord' },
        h('span', { class: 'ln-grosse-sterne' }, [0, 1, 2].map(function (i) { return h('span', { class: i < beste ? '' : 'ln-aus', text: '⭐' }); })),
        h('span', { class: 'ln-hinweis', text: beste ? 'Récord: ' + beste + ' de 3' : 'Aún no hay estrellas' })));
    /* ⭐ Stern-Leiter: alle drei Sterne auf einen Blick */
    var boss = h('div', { class: 'ln-karte ln-boss ln-sternleiter ln-eng' },
      sternRegel('⭐', 1, 'Crece hasta la primera marca de la barra.'),
      sternRegel('⭐', 2, 'Crece hasta la segunda marca.'),
      bossT && bossT.boss ? sternRegel('👑', 3, '¡Devora ' + bossT.boss + '!') : null,
      L.ringErlaubt && L.ringErlaubt(cfg) ? regel('💥', [h('b', { text: 'Después: ¡rompe la cerca!' }), ' Tras la cerca: ' + L.THEMEN[L.NACHBAR[cfg.thema]].symbol + ' ' + L.THEMEN[L.NACHBAR[cfg.thema]].name + ' – todo mucho más grande.']) : null);
    var lieb = L.lieblingFuer ? L.lieblingFuer(cfg) : null;
    var liebK = lieb ? h('div', { class: 'ln-karte ln-eng ln-lieb-karte' }, regel(lieb.sym, [h('b', { text: '💛 Comida favorita: ' + lieb.name }), h('br'), h('small', { text: 'Te hacen crecer el doble de rápido: ¡cada quinto te da una moneda!' })])) : null;
    // 🌶️ Würze: die Extra-Regel dieses Levels
    var wzD = cfg.wuerze && L.WUERZEN[cfg.wuerze];
    var wzK = wzD ? h('div', { class: 'ln-karte ln-eng ln-wuerze-karte' }, regel(wzD.sym, [h('b', { text: '🌶️ Toque: ' + wzD.name }), h('br'), h('small', { text: wzD.text })])) : null;
    var regeln = soGehts('🎯 Cómo se juega', [
      ['🕳️', 'Pasa por debajo de las cosas: las pequeñas caen enseguida.'],
      ['📈', 'Cuanto más comes, más grande te haces.'],
      ['💪', 'Lo que es muy grande se tambalea: déjalo para después.'],
      ['🎁', '¡Las misiones y los regalos traen sorpresas!']]);
    if (cfg.gabel && L.SPIELARTEN) {      // 🧭 Weggabelung: zwei Spielarten zur Wahl – beide zählen für das Level
      var zuletzt = (D.gabelWahl || {})[n];
      var gabelK = h('div', { class: 'ln-karte ln-eng ln-gabel-karte' }, h('h3', { text: '🧭 Encrucijada: ¡elige tu camino!' }),
        h('div', { class: 'ln-gabel' }, cfg.gabel.map(function (a) {
          var A = L.SPIELARTEN[a];
          var k = h('button', { class: 'ln-gabel-art ' + A.farbe, type: 'button' }, h('span', { class: 'ln-ga-sym', text: A.sym }), h('b', { text: A.name }), h('small', { text: A.text }),
            h('i', { text: '⭐ ' + A.regeln[0] + ' · ⭐⭐ ' + A.regeln[1] + ' · ⭐⭐⭐ ' + A.regeln[2] + (zuletzt === a ? ' · ✓ la última vez' : '') }));
          k.addEventListener('click', function () { L.Klang.klick(); S.spiele(L.levelArtCfg(n, a)); });
          return k;
        })));
      var zwei = h('div', { class: 'ln-atmen ln-zwei-los' }, cfg.gabel.map(function (a) {
        var A = L.SPIELARTEN[a];
        return L.knopf(A.sym, A.name, function () { S.spiele(L.levelArtCfg(n, a)); }, 'ln-haupt ln-glanz ln-spielen ' + A.farbe);
      }));
      S.zeige(seite('Nivel ' + n, P.start, raster([kopf, gabelK, liebK]), 'ln-info-seite', zwei), 'info');
      S.hintergrund(cfg);
      return;
    }
    var los = losKnopf('▶', '¡Vamos!', function () { S.spiele(cfg); });
    S.zeige(seite('Nivel ' + n, P.start, raster([kopf, wzK, boss, liebK, regeln]), 'ln-info-seite', los), 'info');
    S.hintergrund(cfg);     // hinten läuft schon die Welt von diesem Level
  };

  /* ===== 💎 Schatzkammer (Bonus-Level) ===== */
  P.schatzInfo = function (k) {
    var cfg = S.schatzCfg(k), th = L.THEMEN.schatz, warSchon = S.bonusWar(k), zs = Math.round(cfg.zeit + L.ausbauWert(D, 'zeit'));
    var chips = [h('span', { text: '🎁 Nivel extra' }), h('span', { text: '⏱ ' + minuten(zs) })];
    if (cfg.parade) {     // 🎪 Riesen-Parade: alle Riesen in einer Welt
      var reihe = h('div', { class: 'ln-parade-reihe' }, L.PARADE_RIESEN.map(function (rk) { var th2 = null; for (var t in L.THEMEN) if (L.THEMEN[t].boss === rk && t !== 'parade') th2 = L.THEMEN[t]; return h('span', { text: th2 ? th2.symbol : '⭐' }); }));
      var pk = infoKopf('🎪', 'ln-w-parade', 'Desfile de gigantes', chips,
        h('p', { class: 'ln-hinweis', text: warSchon ? '¡Los gigantes te esperan otra vez!' : '¡Todos los gigantes de todos los mundos en un solo lugar!' }));
      var pr = soGehts('🎪 Cómo se juega', [
        ['🛣️', 'Sigue el camino de colores, del gigante más pequeño al más grande.'],
        ['📈', 'Come bocados hasta que quepa el siguiente gigante.'],
        ['🪙', '¡Cada gigante da 8 monedas y la torre de televisión, 30!'],
        warSchon ? null : ['🎉', 'La primera vez: ¡25 monedas extra!']]);
      S.zeige(seite('Nivel extra', P.levels, raster([pk, h('div', { class: 'ln-karte ln-eng' }, reihe), pr]), 'ln-info-seite',
        losKnopf('🎪', '¡Al desfile de gigantes!', function () { S.spiele(cfg); })), 'info');
      S.hintergrund(cfg);
      return;
    }
    var kopf = infoKopf('💎', 'ln-w-schatz', 'Cámara del tesoro', chips,
      h('p', { class: 'ln-hinweis', text: warSchon ? '¡Puedes volver a buscar tesoros cuando quieras!' : '¡Lo lograste! Ahora puedes entrar en la cámara del tesoro.' }));
    var regeln = soGehts('🪙 Cómo se juega', [
      ['💰', 'Cada tesoro da monedas: ¡los cofres y las coronas, muchas!'],
      ['📈', 'Cuanto más comes, más grande te haces.'],
      ['👑', 'Al final te espera ' + L.TYPEN[th.boss].boss + ' – ¡30 monedas!'],
      warSchon ? null : ['🎉', 'La primera vez: ¡25 monedas extra!']]);
    S.zeige(seite('Nivel extra', P.levels, raster([kopf, regeln]), 'ln-info-seite',
      losKnopf('💎', '¡A la cámara del tesoro!', function () { S.spiele(cfg); })), 'info');
    S.hintergrund(cfg);
  };

  /* ===== 🎉 Große Sause (nach jedem 5. Level, man kann nicht verlieren) ===== */
  P.sauseInfo = function (k) {
    var cfg = S.sauseCfg(k), A = S.SAUSE_ARTEN[cfg.sorte], warSchon = S.sauseWar(k), rek = (D.sauseRekord || {})[cfg.sorte] || 0, bz = (D.sauseZeit || {})[cfg.sorte] || 0;
    var chips = [h('span', { text: '🎉 Atracón total' }), h('span', { text: '⏱ ' + minuten(cfg.zeit) }), h('span', { text: '😊 sin perder' })];
    var vg = rek ? L.sauseVergleich(rek) : null;
    var kopf = infoKopf(A.sym, 'ln-w-sause', A.name, chips,
      h('p', { class: 'ln-hinweis', text: bz ? '🏆 Mejor tiempo: ' + uhr(bz) + ' en ' + sauseGanz(cfg.sorte).name + ' – ¿puedes ir aún más rápido?' : rek ? '🏆 Tu récord: ' + Math.round(rek) + ' m: tan grande como ' + vg.name + ' ' + vg.sym : '¡Gran Fiesta! Aquí no puedes perder: ¡come sin parar!' }));
    var schritte = {
      turm: [['🍒', 'Come cosas pequeñas hasta que quepa la primera torre.'], ['🏙️', 'Ponte debajo de la torre: ¡se hunde en el agujero piso a piso!'],
        ['📈', 'Cada torre te hace enorme, y la siguiente es aún más alta.'], ['🌆', 'Y al final: ¡toda la ciudad!']],
      domino: [['🎳', '16 cosas en fila, cada una un poco más grande que la anterior.'], ['✨', 'Si una salta, ya cabe en tu agujero: ¡atrápala!'],
        ['🍬', 'De paso, puedes comerte todo lo que hay junto a la avenida.'], ['🏟️', '¡Al final te espera el estadio!']],
      berg: [['🏔️', 'Avalancha tras avalancha baja por la montaña, directo hacia ti.'], ['📈', 'Primero bayas, luego tractores, luego casas enteras: cada avalancha es más grande.'],
        ['🪨', '¡Al final, la Roca Gigante baja rugiendo desde la cima!']] }[cfg.sorte] || [];
    var regeln = soGehts('🎉 Cómo se juega', schritte.concat([['🏆', 'Al final cuenta: ¿qué tan grande se volvió tu agujero?'], warSchon ? null : ['🪙', 'La primera vez: ¡al menos 25 monedas extra!']]));
    S.zeige(seite('Gran Fiesta', P.levels, raster([kopf, regeln]), 'ln-info-seite',
      losKnopf('🎉', '¡A la fiesta!', function () { S.spiele(cfg); })), 'info');
    S.hintergrund(cfg);
  };

  /* ===== 🏙️ Endlos-Stadt „Wie groß wird deine Stadt?“ ===== */
  P.stadtInfo = function () {
    var cfg = S.endlosCfg(), rk = D.stadtRekord || { ringe: 0, groesse: 0 }, vg = rk.groesse ? L.sauseVergleich(rk.groesse * 2) : null;
    var chips = [h('span', { text: '♾️ sin fin' }), h('span', { text: '⏱ ' + minuten(Math.round((cfg.zeit + L.ausbauWert(D, 'zeit')) * (L.stufeVon ? L.stufeVon(D).zeitF : 1))) + ' al inicio' }), h('span', { text: '😊 sin perder' })];
    var kopf = infoKopf('🏙️', 'ln-w-stadt', 'Ciudad sin fin', chips,
      h('p', { class: 'ln-hinweis', text: rk.groesse ? '🏆 Tu récord: ' + L.meter(rk.groesse) + ' – tan grande como ' + vg.name + ' ' + vg.sym + (rk.ringe ? ' · ' + rk.ringe + ' 💥' : '') : '¿Qué tan grande será tu ciudad? ¡Sigue comiendo hacia fuera!' }));
    var regeln = soGehts('🏙️ Cómo se juega', [
      ['🍒', 'Empiezas pequeño, en un mundo al azar.'],
      ['💥', 'Cuando seas lo bastante grande, la cerca cae: ¡detrás todo es más grande!'],
      ['⏱', 'Cada cerca rota: +45 segundos. 👑 Megagigantes: +15 segundos.'],
      ['🏆', 'Cuando se acabe el tiempo, cuenta: ¿qué tan grande es tu agujero?']]);
    S.zeige(seite('Ciudad sin fin', P.start, raster([kopf, regeln]), 'ln-info-seite',
      losKnopf('🏙️', '¡Vamos!', function () { S.spiele(cfg); })), 'info');
    S.hintergrund(cfg);
  };

  /* ===== Level-Karte: ein Weg nach oben ===== */
  P.levels = function () {
    var max = Math.max(D.level + 6, 18), reihe = L.THEMEN_REIHE.length, ABST = 120, SCHILD = 78;
    var SA = S.SAUSE_ALLE, SP = S.sauseDa() ? 76 : 0;      // nach jedem 5. Level etwas Platz für das 🎉-Band
    function yUnten(n) { return 80 + (n - 1) * ABST + Math.floor((n - 1) / reihe) * SCHILD + Math.floor((n - 1) / SA) * SP; }
    var H = yUnten(max) + 130;
    function xP(n) { return 50 + 27 * Math.sin((n - 1) * 0.95); }
    function yO(n) { return H - yUnten(n); }
    var weg = h('div', { class: 'ln-weg', style: { height: H + 'px' } });
    // Weg als Linie (SVG): dunkler Untergrund + gestrichelt; geschaffter Teil gelb
    var ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 100 ' + H); svg.setAttribute('preserveAspectRatio', 'none');
    function pfad(von, bis) {
      var d = 'M' + xP(von) + ' ' + yO(von);
      for (var n = von; n < bis; n++) { var y0 = yO(n), y1 = yO(n + 1), m = (y0 - y1) / 2; d += ' C' + xP(n) + ' ' + (y0 - m) + ' ' + xP(n + 1) + ' ' + (y1 + m) + ' ' + xP(n + 1) + ' ' + y1; }
      return d;
    }
    function linie(d, farbe, breite, strich) {
      var p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', farbe);
      p.setAttribute('stroke-width', breite); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('vector-effect', 'non-scaling-stroke');
      if (strich) p.setAttribute('stroke-dasharray', strich); svg.appendChild(p);
    }
    linie(pfad(1, max), 'rgba(20,10,52,.8)', 26);
    linie(pfad(1, max), 'rgba(255,255,255,.35)', 6, '1 16');
    if (D.level > 1) linie(pfad(1, Math.min(D.level, max)), '#ffd23f', 7, '1 16');
    weg.appendChild(svg);
    for (var n = 1; n <= max; n++) (function (n) {
      var cfg = L.levelCfg(n), th = L.THEMEN[cfg.thema], s = D.sterne[n] || 0, zu = n > D.level, jetzt = n === D.level;
      var b = h('button', { class: 'ln-knoten' + (zu ? ' ln-zu' : '') + (jetzt ? ' ln-jetzt' : ''), type: 'button', style: { left: xP(n) + '%', top: (yO(n) - (jetzt ? 42 : 36)) + 'px' } },
        h('span', { class: 'ln-kreis ln-w-' + cfg.thema }, zu ? '🔒' : th.symbol, h('b', { class: 'ln-nr', text: n }), jetzt ? h('span', { class: 'ln-hier', text: '¡Sigue aquí!' }) : null,
          cfg.wuerze && L.WUERZEN[cfg.wuerze] ? h('span', { class: 'ln-wz-mini', title: '🌶️ ' + L.WUERZEN[cfg.wuerze].name, text: L.WUERZEN[cfg.wuerze].sym }) : null,
          cfg.gabel ? h('span', { class: 'ln-wz-mini ln-gabel-mini', title: '🧭 Encrucijada: ' + cfg.gabel.map(function (a) { return L.SPIELARTEN[a].name; }).join(' o '), text: '🧭' }) : null),
        zu ? null : h('span', { class: 'ln-st' }, '★'.repeat(s), h('i', { text: '★'.repeat(3 - s) })));
      b.addEventListener('click', function () { L.Klang.klick(); if (zu) S.toast('🔒 ¡Supera el nivel ' + (n - 1) + ' primero!'); else P.levelInfo(n); });
      weg.appendChild(b);
      // 💎 nach jedem 3. Level: Schatzkammer als Bonus neben dem Weg
      if (n % S.SCHATZ_ALLE === 0) {
        var k = n / S.SCHATZ_ALLE, offen = S.schatzOffen(k), war = S.bonusWar(k);
        var bx = Math.max(14, Math.min(86, xP(n) > 50 ? xP(n) - 34 : xP(n) + 34));
        var pa = S.istParade(k);
        var bb = h('button', { class: 'ln-knoten ln-bonus' + (offen ? '' : ' ln-zu') + (offen && !war ? ' ln-neu' : ''), type: 'button', style: { left: bx + '%', top: (yO(n) - 30) + 'px' } },
          h('span', { class: 'ln-kreis ' + (pa ? 'ln-w-parade' : 'ln-w-schatz') }, offen ? (pa ? '🎪' : '💎') : '🔒'),
          h('span', { class: 'ln-st', text: offen ? (war ? '✓ Extra' : '¡Extra!') : 'Extra' }));
        bb.addEventListener('click', function () { L.Klang.klick(); if (!offen) S.toast('🔒 ¡Supera el nivel ' + n + ' y se abrirá ' + (pa ? 'el desfile de gigantes!' : 'la cámara del tesoro!')); else P.schatzInfo(k); });
        weg.appendChild(bb);
      }
      // 🎉 nach jedem 5. Level: die Große Sause als buntes Band quer über den Weg
      if (SP && n % SA === 0 && n < max) {
        var sk = n / SA, sOffen = S.sauseOffen(sk), sWar = S.sauseWar(sk), sArt = S.SAUSE_ARTEN[S.sauseArt(sk)];
        var sy = (yO(n) + yO(n + 1)) / 2 + 14 + (n % reihe === 0 ? -(SCHILD / 2 + 10) : 0);    // etwas tiefer: die Sterne vom Level darüber bleiben frei
        var band = h('button', { class: 'ln-sause-band' + (sOffen ? '' : ' ln-zu') + (sOffen && !sWar ? ' ln-neu' : ''), type: 'button', style: { top: sy + 'px' } },
          h('span', { class: 'ln-sb-sym', text: sOffen ? '🎉' : '🔒' }),
          h('span', { class: 'ln-sb-wort' }, 'Gran Fiesta', h('small', { text: sArt.sym + ' ' + sArt.name })),
          h('span', { class: 'ln-sb-rechts', text: !sOffen ? 'tras el nivel ' + n : sWar ? (S.sauseWerte(sk).t ? '⏱ ' + uhr(S.sauseWerte(sk).t) : '🏆 ' + Math.round(S.sauseWerte(sk).d) + ' m') : '¡Nuevo!' }));
        band.addEventListener('click', function () { L.Klang.klick(); if (!sOffen) S.toast('🔒 ¡Supera el nivel ' + n + ' y empieza la Gran Fiesta!'); else P.sauseInfo(sk); });
        weg.appendChild(band);
      }
      if (n % reihe === 0 && n < max) {
        var runde = n / reihe + 1;
        weg.appendChild(h('div', { class: 'ln-schild', style: { top: (yO(n) - ABST / 2 - SCHILD / 2 + 10) + 'px' } }, '🌍 Ronda ' + runde, h('small', { text: 'todo más grande · nueva estación' })));
      }
    })(n);
    weg.appendChild(h('div', { class: 'ln-schild', style: { top: '40px' } }, '✨ Aún más niveles', h('small', { text: 'aparecen si sigues jugando' })));
    S.zeige(seite('Mapa de niveles', P.start, [h('p', { class: 'ln-hinweis', text: 'Toca un nivel. Después de ' + reihe + ' mundos se empieza de nuevo: más grande y a veces en otoño, de noche o con nieve.' }), weg]), 'levels');
    var jetztEl = weg.querySelector('.ln-jetzt'); if (jetztEl) setTimeout(function () { jetztEl.scrollIntoView({ block: 'center' }); }, 30);
  };

  /* ===== Loch-Werkstatt (loch-werkstatt.js) ===== */
  P.werkstatt = function () { L.Werkstatt(S, P); };
  /* ===== 📒 Sticker-Album (loch-album.js) ===== */
  P.album = function () { L.Album(S, P); };

  /* ===== Ausbau: steht in loch-ausbau.js (P.ausbau) ===== */

  /* ===== Abzeichen ===== */
  P.abzeichen = function () {
    var raster = h('div', { class: 'ln-abz' });
    L.ABZEICHEN.forEach(function (a) {
      var ok = !!D.abz[a.id];
      raster.appendChild(h('div', null, h('span', { class: 'ln-medaille' + (ok ? '' : ' ln-nicht'), text: a.sym }), h('b', { text: a.name }), h('small', { text: ok ? '✓ ' + a.text : a.text })));
    });
    var s = D.stat;
    function zahl(w, t) { return h('div', null, h('b', { text: w }), t); }
    var zahlen = h('div', { class: 'ln-karte' }, h('h3', { text: '📊 Tus números' }),
      h('div', { class: 'ln-zahlen' },
        zahl(L.zahl(s.gefressen), 'cosas comidas'), zahl(L.meter(s.groesste || 0), 'agujero más grande'),
        zahl(String(s.bosse || 0), 'gigantes devorados'), zahl(String(s.duellSiege || 0), 'duelos ganados'),
        zahl('×' + (s.besteSerie || 0), 'mejor racha glotona'), zahl(zaehleAbz() + ' / ' + L.ABZEICHEN.length, 'Insignias')),
      h('p', { class: 'ln-hinweis', style: { 'margin-top': '10px', 'text-align': 'center' }, text: '🍎 ' + L.zahl(s.sorte.obst || 0) + ' · 🍬 ' + L.zahl(s.sorte.suess || 0) + ' · 🚗 ' + L.zahl(s.sorte.fahrzeug || 0) + ' · 🏠 ' + L.zahl(s.sorte.haus || 0) + ' · 🌳 ' + L.zahl(s.sorte.baum || 0) }));
    S.zeige(seite('Insignias', P.start, [zahlen, raster], 'ln-menue'), 'abz');
  };

  /* ===== Einstellungen ===== */
  P.einstellungen = function () {
    function schalter(sym, text, an, fn) {
      var k = h('span', { class: 'ln-kipp' + (an ? ' ln-an' : '') });
      var b = h('button', { class: 'ln-schalter', type: 'button' }, h('span', { class: 'ln-sym', text: sym }), h('span', { class: 'ln-wachs', text: text }), k);
      b.addEventListener('click', function () { fn(); S.speichere(); P.einstellungen(); L.Klang.klick(); });
      return b;
    }
    var grafik = h('div', { class: 'ln-karte' }, h('h3', { text: '🖼️ Gráficos' }), h('p', { class: 'ln-hinweis', text: '«Bonito» lo muestra todo redondo y con sombras suaves. «Rápido» ayuda si el teléfono va lento o se calienta.' }),
      h('div', { class: 'ln-wahl', style: { 'margin-top': '10px' } }, [['schoen', '✨ Bonito'], ['schnell', '⚡ Rápido']].map(function (g) {
        return L.knopf(null, g[1], function () { if (D.set.grafik !== g[0]) { D.set.grafik = g[0]; S.speichere(); S.motorNeu(); } P.einstellungen(); }, 'ln-klein' + (D.set.grafik === g[0] ? ' ln-an' : ''));
      })));
    /* ⚙️ Spielstufe: Entspannt / Normal / Profi (mehr oder weniger Zeit, gemütliche oder flinke Computer-Löcher) */
    var stufeJetzt = D.set.stufe || 'normal';
    var stufeK = L.STUFEN ? h('div', { class: 'ln-karte' }, h('h3', { text: '🎚️ Dificultad' }),
      h('p', { class: 'ln-hinweis', text: (L.STUFEN[stufeJetzt] || L.STUFEN.normal).sym + ' ' + (L.STUFEN[stufeJetzt] || L.STUFEN.normal).text + ' – vale para todos los niveles y duelos.' }),
      h('div', { class: 'ln-wahl', style: { 'margin-top': '10px' } }, Object.keys(L.STUFEN).map(function (k) {
        var A = L.STUFEN[k];
        return L.knopf(null, A.sym + ' ' + A.name, function () { if (stufeJetzt !== k) { D.set.stufe = k; S.speichere(); } P.einstellungen(); }, 'ln-klein' + (stufeJetzt === k ? ' ln-an' : ''));
      }))) : null;
    /* ↺ Spielstand zurücksetzen: erst eine klare Rückfrage (was ist alles weg?), danach „↩ Rückgängig“ */
    var resetPlatz = h('div');
    var resetKnopf = L.knopf('↺', 'Reiniciar progreso …', function () {
      resetKnopf.style.display = 'none';
      var weg = h('ul', { class: 'ln-weg-liste' },
        h('li', { text: '🗺️ Nivel ' + D.level + ' y las ' + sternSumme() + ' ⭐' }),
        h('li', { text: '🪙 ' + L.kurz(D.taler) + ' monedas y todas las mejoras' }),
        h('li', { text: '📒 Stickers, 🏅 insignias y récords' }),
        h('li', { text: '🎨 los adornos de tu agujero' }));
      var frage = h('div', { class: 'ln-karte ln-rueckfrage' },
        h('h3', { text: '↺ ¿De verdad empezar de cero?' }),
        h('p', { class: 'ln-hinweis', text: 'Se borrará:' }), weg,
        h('p', { class: 'ln-hinweis', text: 'Tranquilo: justo después puedes recuperarlo con «↩ Deshacer».' }),
        h('div', { class: 'ln-wahl' },
          L.knopf('↩', 'No, conservar', function () { frage.remove(); resetKnopf.style.display = ''; }, 'ln-gruen'),
          L.knopf('↺', 'Sí, reiniciar', function () {
            S.sicherung = JSON.stringify(D); S.zuruecksetzen(); S.toast('↺ Todo empieza de cero.', '↩ Deshacer', function () { S.wiederherstellen(); });
          }, 'ln-rot')));
      resetPlatz.appendChild(frage);
    }, 'ln-breit');
    resetPlatz.appendChild(resetKnopf);
    S.zeige(seite('Ajustes', P.start, [
      schalter('🔊', 'Sonidos', D.set.ton, function () { D.set.ton = !D.set.ton; S.tonSetzen(); }),
      schalter('🎵', 'Música', D.set.musik, function () { D.set.musik = !D.set.musik; S.tonSetzen(); }),
      schalter('📳', 'Vibración', D.set.vib, function () { D.set.vib = !D.set.vib; S.tonSetzen(); }),
      stufeK, grafik, resetPlatz], 'ln-menue'), 'einst');
  };

  /* ===== Ende einer Runde: mit Trommelwirbel, Sternen, Trara + Feuerwerk ===== */
  P.ende = function (erg, belohnung, neuAbz) {
    var cfg = erg.cfg, th = L.THEMEN[cfg.thema], titel, farbe = null, unter = '', knoepfe = [], gut = false, gross = false;
    if (erg.modus === 'duell') {
      titel = erg.platz === 1 ? '🏆 ¡Ganaste!' : erg.platz <= 3 ? '🥈 ¡Puesto ' + erg.platz + '!' : '😅 Puesto ' + erg.platz;
      unter = erg.platz === 1 ? '¡Eres el agujero más grande!' : '¡Casi! La próxima vez te los tragas a todos.';
      gut = erg.platz <= 3; gross = erg.platz === 1;
      knoepfe.push(L.knopf('⚔️', 'Otro duelo', function () { S.spiele(S.duellCfg()); }, 'ln-haupt ln-breit ln-glanz'));
    } else if (erg.modus === 'endlos') {      // 🏙️ Endlos-Stadt
      var rgE = erg.ring || { ringe: 0, riesen: 0 };
      vg = L.sauseVergleich(erg.groesse * 2);
      gut = true; gross = !!erg.rekordNeu || rgE.ringe >= 3;
      titel = erg.rekordNeu ? '🏆 ¡Nuevo récord!' : rgE.ringe ? '🏙️ ¡Qué ciudad!' : '⏱ ¡Se acabó el tiempo!';
      unter = rgE.ringe ? rgE.ringe + (rgE.ringe === 1 ? ' cerca rota' : ' cercas rotas') + ' – ¡tu agujero es tan grande como ' + vg.name + '!' : '¡Tu agujero es tan grande como ' + vg.name + '! ¡La próxima vez romperás la cerca!';
      knoepfe.push(L.knopf('🔄', '¡Otra vez!', function () { S.spiele(S.endlosCfg()); }, 'ln-haupt ln-breit ln-glanz'));
    } else if (erg.modus === 'tages') {
      titel = '📅 ¡Hecho!'; unter = 'Festín del día: ' + L.zahl(erg.punkte) + ' puntos'; gut = true;
    } else if (erg.modus === 'sause') {
      var su = erg.sause || { geschafft: 0, von: 0, d: erg.groesse * 2 }, vg = erg.ganz ? sauseGanz(cfg.sorte) : L.sauseVergleich(su.d);
      gut = true; gross = erg.ganz || (!!su.von && su.geschafft === su.von);
      titel = erg.ganz ? '🏆 ¡Te lo comiste todo!' : '🎉 ¡Qué fiesta!';
      unter = (erg.ganz ? '¡Devoraste ' + vg.name + ' en ' + uhr(erg.zeitGebraucht) + '!' : '¡Tu agujero es tan grande como ' + vg.name + '!') + (erg.erstesMal ? ' Y además, ' + L.kurz(erg.sauseBonus || 25) + ' monedas extra.' : '');
      knoepfe.push(L.knopf('▶', 'Ir al nivel ' + D.level, function () { P.levelInfo(D.level); }, 'ln-haupt ln-breit ln-glanz'));
      knoepfe.push(L.knopf('🔄', 'Otra fiesta', function () { S.spiele(cfg); }, 'ln-breit'));
    } else if (erg.modus === 'schatz') {
      gut = true; gross = erg.boss || erg.goldTaler >= 80;
      titel = cfg.parade ? (erg.riesen ? '🎪 ' + erg.riesen + ' de ' + L.PARADE_RIESEN.length + ' gigantes' : '🎪 ¡Se acabó el desfile!') : '💎 ¡Tesoro rescatado!'; unter = '¡Devoraste ' + L.kurz(erg.goldTaler || 0) + ' monedas!' + (erg.erstesMal ? ' Y además, ' + L.kurz(erg.schatzBonus || 25) + ' monedas extra.' : '');
      if (cfg.parade) gross = erg.riesen >= L.PARADE_RIESEN.length;
      knoepfe.push(L.knopf('▶', 'Ir al nivel ' + D.level, function () { P.levelInfo(D.level); }, 'ln-haupt ln-breit ln-glanz'));
      knoepfe.push(L.knopf('🔄', cfg.parade ? 'Otra vez al desfile' : 'Buscar tesoros otra vez', function () { S.spiele(cfg); }, 'ln-breit'));
    } else {
      gut = erg.sterne >= 1; gross = erg.sterne === 3 || erg.grund === 'leer';
      titel = erg.grund === 'leer' ? '🏆 ¡Te lo comiste todo!' : gut ? (erg.sterne === 3 ? '🎉 ¡Genial!' : '👍 ¡Lo lograste!') : '😅 ¡Casi!';
      unter = gut ? 'Nivel ' + cfg.level + ' · ' + th.name : 'Tienes que crecer un poco más para la primera estrella. ¡Inténtalo otra vez!';
      var SA2 = cfg.spielart && L.SPIELARTEN ? L.SPIELARTEN[cfg.spielart] : null;
      if (SA2) {          // 🧭 Spielart: eigener Titel + Satz
        if (cfg.spielart === 'wettlauf') titel = erg.platz === 1 ? '🏁 ¡Ganaste!' : erg.platz <= 3 ? '🏁 ' + platzText(erg.platz) + '!' : '😅 ' + platzText(erg.platz);
        unter = (gut ? SA2.sym + ' ' + SA2.name + ': ' + (erg.spielart ? erg.spielart.wert : '') : cfg.spielart === 'wettlauf' ? 'Los otros agujeros fueron más rápidos: ¡come más deprisa! O toma el otro camino.' :
          'Te falta poquito para la primera estrella. ¡Inténtalo otra vez o toma el otro camino!');
        var anderer = (cfg.gabel || []).filter(function (a) { return a !== cfg.spielart; })[0];
        if (!gut && anderer) knoepfe.push(L.knopf(L.SPIELARTEN[anderer].sym, L.SPIELARTEN[anderer].name, function () { S.spiele(L.levelArtCfg(cfg.level, anderer)); }, 'ln-breit'));
      }
      var bonusK = gut && cfg.level % S.SCHATZ_ALLE === 0 && !S.bonusWar(cfg.level / S.SCHATZ_ALLE) ? cfg.level / S.SCHATZ_ALLE : 0;
      var sauseK = gut && cfg.level % S.SAUSE_ALLE === 0 && S.sauseOffen(cfg.level / S.SAUSE_ALLE) && !S.sauseWar(cfg.level / S.SAUSE_ALLE) ? cfg.level / S.SAUSE_ALLE : 0;
      if (sauseK) { knoepfe.push(L.knopf('🎉', '¡Gran Fiesta!', function () { P.sauseInfo(sauseK); }, 'ln-haupt ln-breit ln-glanz ln-gold')); bonusK = bonusK || -1; }
      if (bonusK > 0) knoepfe.push(S.istParade(bonusK) ? L.knopf('🎪', 'Extra: ¡desfile de gigantes!', function () { P.schatzInfo(bonusK); }, 'ln-haupt ln-breit ln-glanz ln-gold') : L.knopf('💎', 'Extra: ¡cámara del tesoro!', function () { P.schatzInfo(bonusK); }, 'ln-haupt ln-breit ln-glanz ln-gold'));
      if (gut) knoepfe.push(L.knopf('▶', 'Ir al nivel ' + (cfg.level + 1), function () { P.levelInfo(cfg.level + 1); }, bonusK ? 'ln-breit' : 'ln-haupt ln-breit ln-glanz'));
      knoepfe.push(L.knopf('🔄', 'Otra vez', function () { S.spiele(cfg); }, gut ? 'ln-breit' : 'ln-haupt ln-breit'));
    }
    if (!gut) farbe = 'weiss';
    knoepfe.push(L.knopf('🏠', 'Menú', P.start, 'ln-breit'));
    var tt = teile(titel);
    var sterne = h('div', { class: 'ln-sterne' }, [0, 1, 2].map(function () { return h('span', { text: '⭐' }); }));
    var beute = h('div', { class: 'ln-beute' });     // die 5 größten Sorten zuerst (spart Platz, das Wichtigste steht vorn)
    Object.keys(L.SORTEN).concat(['sonst']).filter(function (s) { return erg.sorte[s]; })
      .sort(function (a, b) { return erg.sorte[b] - erg.sorte[a]; }).slice(0, 5).forEach(function (s) {
        var so = L.SORTEN[s] || { sym: '📦', name: 'Otros' };
        beute.appendChild(h('span', { text: so.sym + ' ' + L.zahl(erg.sorte[s]) + ' ' + so.name }));
      });
    var zahlen = h('div', { class: 'ln-zahlen' },
      h('div', null, h('b', { text: L.zahl(erg.gefressen) }), 'cosas comidas'),
      h('div', null, h('b', { text: L.meter(erg.groesse) }), 'tamaño del agujero'),
      erg.modus === 'endlos' ? h('div', null, h('b', { text: '💥 ' + ((erg.ring || {}).ringe || 0) }), (erg.ring || {}).ringe === 1 ? 'cerca rota' : 'cercas rotas') :
        h('div', null, h('b', { text: erg.platz ? platzText(erg.platz) : Math.floor(erg.prozent * 100) + ' %' }), erg.platz ? 'de ' + erg.rangliste.length : 'del mundo'),
      h('div', null, h('b', { text: '+' + L.kurz(belohnung) + ' 🪙' }), 'monedas'));
    /* kleine Extras als bunte Plaketten in EINER Zeile statt vieler Textzeilen */
    var extras = [
      erg.sause && erg.sause.von ? ({ turm: '🏙️ ', domino: '🎳 ', berg: '🏔️ ' }[erg.sause.art] || '🎉 ') + erg.sause.geschafft + ' de ' + erg.sause.von +
        ({ turm: ' torres', domino: ' de la fila', berg: ' avalanchas' }[erg.sause.art] || '') : '',
      erg.ring && erg.ring.ringe && !erg.ring.endlos ? '💥 ' + erg.ring.symbol + ' ' + erg.ring.name + ' ' + Math.floor(erg.ring.proz * 100) + ' %' : '',
      erg.ring && erg.ring.riesen ? '👑 ' + (erg.ring.riesen > 1 ? erg.ring.riesen + ' megagigantes' : '¡Megagigante!') : '',
      erg.restZeit ? '⏱ ' + erg.restZeit + ' s restantes' : '',
      erg.goldTaler && erg.modus !== 'schatz' ? '🪙 +' + L.kurz(erg.goldTaler) + ' extra' : '',
      erg.mutprobe ? '🏅 Reto' : '',
      erg.liebling && erg.liebling.n ? '💛 ' + erg.liebling.n + ' ' + erg.liebling.name : '',
      erg.aufgaben ? '🎯 ' + erg.aufgaben + (erg.aufgaben === 1 ? ' misión' : ' misiones') : '',
      erg.geschenke ? '🎁 ' + erg.geschenke + (erg.geschenke === 1 ? ' regalo' : ' regalos') : '',
      erg.schatzFund ? '💰 Tesoro encontrado' : '',
      erg.wocheNeu && erg.wocheNeu.length ? '📅 ¡Misión semanal lograda!' : ''].filter(Boolean);
    /* links = Titel + Sterne, rechts = Einzelheiten (hochkant untereinander, quer nebeneinander) */
    var karte = h('div', { class: 'ln-karte ln-ende' }, h('div', { class: 'ln-ende-links' },
      h('div', { class: 'ln-ende-titel' }, tt[0] ? h('span', { class: 'ln-gross', text: tt[0] }) : null, L.titel(tt[1], farbe)),
      h('p', { class: 'ln-unter', text: unter }),
      erg.modus === 'abenteuer' || erg.modus === 'schatz' ? sterne : null,
      erg.modus === 'schatz' ? h('div', { class: 'ln-schatz-summe' }, h('span', { text: '🪙' }), h('b', { text: '+' + L.kurz(belohnung) })) : null,
      erg.boss && erg.modus !== 'endlos' ? h('p', { class: 'ln-ende-boss', text: '👑 ¡Devoraste ' + erg.bossName + ' de un bocado!' }) : null,
      erg.modus === 'endlos' && vg ? h('div', { class: 'ln-sause-gross' }, h('span', { class: 'ln-sg-sym', text: vg.sym }),
        h('span', null, h('small', { text: 'Tu agujero es tan grande como' }), h('b', { text: vg.name }),
          h('em', { text: erg.rekordNeu ? '🏆 ¡Nuevo récord: ' + L.meter(erg.groesse) + '!' : erg.rekordAlt ? '🏆 Récord: ' + L.meter(Math.max(erg.rekordAlt, erg.groesse)) : '🕳️ ' + L.meter(erg.groesse) }))) : null,
      erg.modus === 'sause' ? h('div', { class: 'ln-sause-gross' }, h('span', { class: 'ln-sg-sym', text: vg.sym }),
        h('span', null, h('small', { text: erg.ganz ? 'Devoraste:' : 'Tan grande como' }), h('b', { text: vg.name }),
          h('em', { text: erg.ganz ? (erg.zeitNeu ? '🏆 ¡Nuevo mejor tiempo: ' + uhr(erg.zeitGebraucht) + '!' : '⏱ ' + uhr(erg.zeitGebraucht) + ' · récord ' + uhr(erg.zeitAlt)) :
            erg.rekordNeu ? '🏆 ¡Nuevo récord: ' + Math.round(su.d) + ' m!' : 'Récord: ' + Math.round(erg.rekordAlt) + ' m' }))) : null,
      erg.modus !== 'sause' && erg.modus !== 'endlos' && !erg.boss && erg.groesstes && L.stickerEl ? h('div', { class: 'ln-groesster' }, L.stickerEl(erg.groesstes, 'ln-st-bild'), h('span', null, h('small', { text: 'Tu bocado más grande:' }), h('b', { text: L.dingName(erg.groesstes) }))) : null),
      h('div', { class: 'ln-ende-rechts' },
      extras.length ? h('div', { class: 'ln-extras' }, extras.map(function (t) { return h('span', { text: t }); })) : null,
      zahlen, beute,
      erg.neuSticker && erg.neuSticker.length ? h('div', { class: 'ln-ende-sticker' }, h('span', { text: '📒 +' + erg.neuSticker.length + ' al álbum' }),
        erg.neuSticker.slice(0, 6).map(function (k, i) { var im = L.stickerEl(k, 'ln-st-bild'); im.title = L.dingName(k); im.style.animationDelay = (0.6 + i * 0.12) + 's'; return im; })) : null,
      erg.rangliste ? h('div', { class: 'ln-beute' }, erg.rangliste.map(function (r, i) { return h('span', { text: (i + 1) + '. ' + r.name + ' · ' + L.meter(r.groesse), style: r.du ? { background: '#ffd54a', color: '#3a2500' } : null }); })) : null,
      neuAbz.length ? h('div', { class: 'ln-neu-abz' }, h('b', { text: neuAbz.length === 1 ? '🏅 Nueva insignia:' : '🏅 Nuevas:' }), neuAbz.map(function (a) { return h('span', { text: a.sym + ' ' + a.name }); })) : null));
    /* Knöpfe fest unten: der wichtigste groß, die anderen klein nebeneinander */
    var fussReihe = knoepfe.slice(1);
    fussReihe.forEach(function (b) {
      b.classList.remove('ln-breit', 'ln-haupt'); b.classList.add('ln-fuss-klein');
      var w = b.querySelector('.ln-wort'), m = w && /^Weiter zu (Level \d+)$/.exec(w.textContent);
      if (m) w.textContent = m[1];      // klein: „▶ Level 4“ statt „Weiter zu Level 4“ (passt in eine Zeile)
    });
    var fuss = [h('div', { class: 'ln-atmen' }, knoepfe[0]), fussReihe.length ? h('div', { class: 'ln-fuss-reihe' }, fussReihe) : null];
    S.zeige(seite(null, null, karte, 'ln-ende-seite', fuss), 'ende');

    /* Jubel: erst Trommelwirbel, dann Sterne einzeln, dann Trara + Feuerwerk + Applaus */
    var K = L.Klang, sp = sterne.children, n = erg.modus === 'abenteuer' || erg.modus === 'schatz' ? erg.sterne : 0, t = 0;
    if (n > 0) { K.trommelwirbel(0.9); t = 1000; }
    for (var i = 0; i < n; i++) (function (i) { setTimeout(function () { if (S.ort !== 'ende') return; sp[i].classList.add('ln-an'); K.sternPling(i); }, t + i * 430); })(i);
    t += n * 430 + 150;
    setTimeout(function () {
      if (S.ort !== 'ende') return;
      if (gut) {
        K.trara(gross); if (gross || n >= 2) K.applaus(gross ? 3 : 2);
        L.feuerwerk(S.wurzel, { raketen: gross ? 9 : 4, dauer: gross ? 3.2 : 1.8 });
        L.konfetti(S.wurzel, gross ? 70 : 40);
      } else K.ende(false);
      if (neuAbz.length) setTimeout(function () { if (S.ort === 'ende') K.abzeichen(); }, 900);
    }, t);
  };

  return P;
};
})();
/* 🕳️ Loch Nimmersatt – Teil 9b: Loch-Werkstatt – jeder gestaltet seinen Rand selbst.
   Das Loch selbst bleibt IMMER schwarz – Farbe, Muster, Breite, Leuchten, Deko und Name gelten nur für den Rand.
   Alles kann man erst anprobieren (am echten 3D-Loch hinter der Seite) und dann kaufen. */
(function () {
'use strict';
var L = window.LochTeile, h = L.h;

L.FARBEN = [
  { id: 'schwarz', name: 'Negro', hex: 0x111111, css: '#1a1a1a', preis: 0 },
  { id: 'weiss', name: 'Blanco', hex: 0xf4f4f4, css: '#f4f4f4', preis: 0 },
  { id: 'rot', name: 'Rojo', hex: 0xff3b30, css: '#ff3b30', preis: 0 },
  { id: 'blau', name: 'Azul', hex: 0x2196f3, css: '#2196f3', preis: 0 },
  { id: 'gruen', name: 'Verde', hex: 0x4ade80, css: '#4ade80', preis: 0 },
  { id: 'gelb', name: 'Amarillo', hex: 0xffd23f, css: '#ffd23f', preis: 0 },
  { id: 'orange', name: 'Naranja', hex: 0xff8a1c, css: '#ff8a1c', preis: 25 },
  { id: 'pink', name: 'Rosa', hex: 0xff5fb0, css: '#ff5fb0', preis: 25 },
  { id: 'lila', name: 'Morado', hex: 0x9c6bff, css: '#9c6bff', preis: 25 },
  { id: 'tuerkis', name: 'Turquesa', hex: 0x2dd4bf, css: '#2dd4bf', preis: 25 },
  { id: 'himmel', name: 'Celeste', hex: 0x7dd3fc, css: '#7dd3fc', preis: 25 },
  { id: 'schoko', name: 'Chocolate', hex: 0x8d5a2b, css: '#8d5a2b', preis: 25 },
  { id: 'eis', name: 'Cristal de hielo', hex: 0xb3ecff, css: '#b3ecff', preis: 120, schein: 0x80d8ff },
  { id: 'gold', name: 'Oro', hex: 0xffd54a, css: '#ffd54a', bild: 'linear-gradient(135deg,#fff3a8,#ffd54a 45%,#b97c00)', preis: 200, anim: 'puls', schein: 0xffb300 },
  { id: 'lava', name: 'Lava', hex: 0xff5a00, css: '#ff5a00', bild: 'linear-gradient(135deg,#ffcf3a,#ff5a00 50%,#b3001b)', preis: 250, anim: 'lava', schein: 0xff3d00 },
  { id: 'galaxie', name: 'Galaxia', hex: 0x9c6bff, css: '#9c6bff', bild: 'linear-gradient(135deg,#ff7cf5,#7c4dff 50%,#2b1260)', preis: 350, anim: 'galaxie', schein: 0x7c4dff },
  { id: 'regenbogen', name: 'Arcoíris', hex: 0xff3b30, css: '#ff3b30', bild: 'linear-gradient(90deg,#ff4d4d,#ffd84d,#4ade80,#60a5fa,#c084fc)', preis: 500, anim: 'regenbogen', schein: 0xffffff }
];
L.MUSTER = [
  { id: 'einfach', name: 'Liso', preis: 0 },
  { id: 'streifen', name: 'Bastón de caramelo', preis: 0 },
  { id: 'punkte', name: 'Lunares', preis: 40 },
  { id: 'zacken', name: 'Zigzag', preis: 50 },
  { id: 'schach', name: 'Cuadros', preis: 60 },
  { id: 'sterne', name: 'Estrellas', preis: 80 },
  { id: 'herzen', name: 'Corazones', preis: 80 },
  { id: 'blitze', name: 'Rayos', preis: 100 },
  { id: 'pfoten', name: 'Huellitas', preis: 100 },
  { id: 'flammen', name: 'Llamas', preis: 150 }
];
L.BREITEN = [
  { id: 'duenn', name: 'Fino', b: 0.05, preis: 0 }, { id: 'mittel', name: 'Medio', b: 0.09, preis: 0 },
  { id: 'dick', name: 'Grueso', b: 0.14, preis: 0 }, { id: 'riesig', name: 'Extragrueso', b: 0.21, preis: 0 }
];
L.LEUCHTEN = [
  { id: 'aus', name: 'Apagado', f: 0, preis: 0 }, { id: 'sanft', name: 'Suave', f: 0.55, preis: 0 }, { id: 'stark', name: 'Fuerte', f: 1, preis: 60 }
];
L.DEKO = [
  { id: 'keine', name: 'Ninguno', preis: 0, zeichen: '✖️' },
  { id: 'sterne', name: 'Estrellitas', preis: 60, emo: ['⭐'], n: 10 },
  { id: 'herzen', name: 'Corazoncitos', preis: 60, emo: ['❤️', '💖'], n: 10 },
  { id: 'blumen', name: 'Florecitas', preis: 80, emo: ['🌼', '🌸'], n: 10 },
  { id: 'fruechte', name: 'Frutas', preis: 80, emo: ['🍓', '🍊', '🍇', '🍋'], n: 12 },
  { id: 'funkeln', name: 'Destellos', preis: 100, emo: ['✨'], n: 12 },
  { id: 'zaehne', name: 'Dientes de monstruo', preis: 120, zeichen: '🦷' },
  { id: 'kronen', name: 'Coronas', preis: 200, emo: ['👑'], n: 8 },
  { id: 'flammen', name: 'Fuego', preis: 250, emo: ['🔥'], n: 22 }
];
/* ✨ Spur: ein Glitzer-Schweif hinter dem Loch, solange es fährt (das Loch selbst bleibt schwarz) */
L.SPUREN = [
  { id: 'keine', name: 'Ninguno', preis: 0, punkte: [] },
  { id: 'funken', name: 'Chispas', preis: 40, punkte: ['#ffd23f', '#ff8a1c', '#fff3a8'] },
  { id: 'sterne', name: 'Polvo de estrellas', preis: 60, punkte: ['#fff7c2', '#ffe04a', '#ffffff'] },
  { id: 'herzen', name: 'Nube de corazones', preis: 60, punkte: ['#ff5fb0', '#ff9ad5', '#ff3b6b'] },
  { id: 'blasen', name: 'Burbujas', preis: 80, punkte: ['#bfefff', '#e6f9ff', '#9fd8ff'] },
  { id: 'schnee', name: 'Magia de nieve', preis: 80, punkte: ['#ffffff', '#dff3ff', '#c7e6ff'] },
  { id: 'regenbogen', name: 'Arcoíris', preis: 150, punkte: ['#ff4d4d', '#ffd84d', '#4ade80', '#60a5fa', '#c084fc'] },
  { id: 'gold', name: 'Lluvia de oro', preis: 200, punkte: ['#fff3a8', '#ffd54a', '#e0a800'] }
];
/* 🔊 Klang: wie es klingt, wenn etwas ins Loch fällt (nur Geräusche, keine Stimme) */
L.KLAENGE = [
  { id: 'standard', name: 'Glup', preis: 0, sym: '🫧' },
  { id: 'xylophon', name: 'Xilófono', preis: 40, sym: '🎵' },
  { id: 'tropfen', name: 'Gotas', preis: 60, sym: '💧' },
  { id: 'mampf', name: 'Ñam', preis: 60, sym: '😋' },
  { id: 'glocke', name: 'Campanitas', preis: 80, sym: '🔔' },
  { id: 'laser', name: 'Espacio', preis: 100, sym: '🛸' },
  { id: 'trommel', name: 'Tambor', preis: 100, sym: '🥁' }
];
var ARTEN = { farbe: L.FARBEN, farbe2: L.FARBEN, muster: L.MUSTER, breite: L.BREITEN, leuchten: L.LEUCHTEN, deko: L.DEKO, spur: L.SPUREN, klang: L.KLAENGE };
function finde(liste, id) { for (var i = 0; i < liste.length; i++) if (liste[i].id === id) return liste[i]; return null; }
L.dekoInfo = function (id) { return finde(L.DEKO, id); };
L.lochStandard = function () { return { farbe: 'schwarz', farbe2: 'weiss', muster: 'einfach', breite: 'duenn', leuchten: 'aus', deko: 'keine', spur: 'keine', klang: 'standard', name: '' }; };

/* Aus der Auswahl wird das, was der 3D-Teil zum Zeichnen braucht */
L.lookAus = function (lo) {
  lo = lo || L.lochStandard();
  var f = finde(L.FARBEN, lo.farbe) || L.FARBEN[0], f2 = finde(L.FARBEN, lo.farbe2) || L.FARBEN[1];
  var b = finde(L.BREITEN, lo.breite) || L.BREITEN[0], le = finde(L.LEUCHTEN, lo.leuchten) || L.LEUCHTEN[0];
  return { farbe: f.hex, farbe2: f2.hex, css1: f.css, css2: f2.css, muster: lo.muster || 'einfach', breite: b.b, anim: f.anim || null,
    schein: le.f > 0 ? (f.schein != null ? f.schein : f.hex) : null, scheinStark: le.f || 1, deko: lo.deko || 'keine',
    spur: lo.spur || 'keine', klang: lo.klang || 'standard' };
};

/* ---- Muster malen (für den Rand im Spiel UND die kleinen Vorschau-Bildchen) ----
   Leinwand-Kachel W×H (2:1). Oben = Außenkante, unten = Innenkante am Loch. */
function stern(x, cx, cy, r) { x.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); }
function herz(x, cx, cy, s) {
  x.beginPath(); x.moveTo(cx, cy + s * 0.85);
  x.bezierCurveTo(cx - s * 1.2, cy + s * 0.1, cx - s * 0.75, cy - s * 0.95, cx, cy - s * 0.35);
  x.bezierCurveTo(cx + s * 0.75, cy - s * 0.95, cx + s * 1.2, cy + s * 0.1, cx, cy + s * 0.85); x.fill();
}
function blitz(x, cx, cy, s) {
  x.beginPath(); x.moveTo(cx + 0.15 * s, cy - s); x.lineTo(cx - 0.45 * s, cy + 0.1 * s); x.lineTo(cx - 0.02 * s, cy + 0.1 * s);
  x.lineTo(cx - 0.2 * s, cy + s); x.lineTo(cx + 0.45 * s, cy - 0.15 * s); x.lineTo(cx + 0.03 * s, cy - 0.15 * s); x.closePath(); x.fill();
}
function pfote(x, cx, cy, s) {
  x.beginPath(); x.ellipse(cx, cy + s * 0.3, s * 0.5, s * 0.42, 0, 0, Math.PI * 2); x.fill();
  [[-0.55, -0.25], [-0.2, -0.62], [0.2, -0.62], [0.55, -0.25]].forEach(function (p) { x.beginPath(); x.ellipse(cx + p[0] * s, cy + p[1] * s, s * 0.17, s * 0.22, p[0] * 0.5, 0, Math.PI * 2); x.fill(); });
}
L.musterMalen = function (x, W, H, id, c1, c2) {
  x.fillStyle = c1; x.fillRect(0, 0, W, H); x.fillStyle = c2;
  var i;
  if (id === 'streifen') for (i = -1; i < 3; i++) { var o = i * W / 2; x.beginPath(); x.moveTo(o, H); x.lineTo(o + W / 4, H); x.lineTo(o + W / 2, 0); x.lineTo(o + W / 4, 0); x.closePath(); x.fill(); }
  else if (id === 'punkte') [W / 4, W * 3 / 4].forEach(function (cx) { x.beginPath(); x.arc(cx, H / 2, H * 0.27, 0, Math.PI * 2); x.fill(); });
  else if (id === 'zacken') for (i = 0; i < 4; i++) { x.beginPath(); x.moveTo(i * W / 4, H); x.lineTo(i * W / 4 + W / 8, H * 0.12); x.lineTo((i + 1) * W / 4, H); x.closePath(); x.fill(); }
  else if (id === 'schach') for (i = 0; i < 4; i++) x.fillRect(i * W / 4, (i % 2) * H / 2, W / 4, H / 2);
  else if (id === 'sterne') [W / 4, W * 3 / 4].forEach(function (cx) { stern(x, cx, H / 2 + 2, H * 0.4); });
  else if (id === 'herzen') [W / 4, W * 3 / 4].forEach(function (cx) { herz(x, cx, H / 2 + 2, H * 0.36); });
  else if (id === 'blitze') [W / 4, W * 3 / 4].forEach(function (cx) { blitz(x, cx, H / 2, H * 0.42); });
  else if (id === 'pfoten') [W / 4, W * 3 / 4].forEach(function (cx, k) { pfote(x, cx, H / 2 + (k ? -3 : 3), H * 0.36); });
  else if (id === 'flammen') {
    for (i = 0; i < 2; i++) {
      var b = i * W / 2;
      x.beginPath(); x.moveTo(b, H);
      x.bezierCurveTo(b + W * 0.05, H * 0.55, b + W * 0.2, H * 0.6, b + W * 0.16, H * 0.05);
      x.bezierCurveTo(b + W * 0.3, H * 0.35, b + W * 0.36, H * 0.4, b + W * 0.38, H * 0.2);
      x.bezierCurveTo(b + W * 0.47, H * 0.5, b + W * 0.5, H * 0.75, b + W * 0.5, H);
      x.closePath(); x.fill();
    }
  }
};

/* ---- Deko-Bildchen (Emoji auf durchsichtigem Grund) + Monster-Zähne ---- */
var EMO_SCHRIFT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
L.emojiLeinwand = function (e) {
  var c = document.createElement('canvas'); c.width = c.height = 128;
  var x = c.getContext('2d', { willReadFrequently: true }); x.font = '100px ' + EMO_SCHRIFT; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(e, 64, 70); return c;
};
L.zahnLeinwand = function () {
  var c = document.createElement('canvas'); c.width = 128; c.height = 64;
  var x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#fffdf4'; x.strokeStyle = '#cfc7b0'; x.lineWidth = 3;
  x.beginPath(); x.moveTo(10, 0); x.lineTo(118, 0); x.quadraticCurveTo(80, 30, 66, 58); x.quadraticCurveTo(64, 62, 62, 58); x.quadraticCurveTo(48, 30, 10, 0); x.closePath();
  x.fill(); x.stroke();
  return c;
};

/* Gibt es etwas Neues, das man sich leisten kann? (roter Punkt am Knopf „Mein Loch“) */
L.werkstattNeu = function (D) {
  var B = D.lochBesitz || {};
  return ['farbe', 'muster', 'leuchten', 'deko', 'spur', 'klang'].some(function (art) {
    return ARTEN[art].some(function (o) { return o.preis > 0 && o.preis <= D.taler && (B[art] || []).indexOf(o.id) < 0; });
  });
};

/* ---- Aussehen der Werkstatt-Seite ---- */
var F = 'font-family:var(--ls);font-weight:400;font-synthesis:none;letter-spacing:.3px;';
var CSS = [
  '.ln-werkstatt-seite{background:linear-gradient(180deg,rgba(20,10,52,.85) 0px,rgba(20,10,52,.2) 90px,rgba(20,10,52,0) 130px,rgba(20,10,52,0) calc(130px + 22vh),rgba(20,10,52,.75) calc(170px + 32vh),rgba(20,10,52,.9) 100%)}',
  '.ln-schaufenster{position:relative;height:clamp(150px,32vh,320px);pointer-events:none;flex:none}',
  '.ln-schaufenster span{position:absolute;left:50%;bottom:4px;transform:translateX(-50%);padding:5px 12px;border-radius:99px;background:rgba(20,10,52,.7);font-size:13.5px;font-weight:700;white-space:nowrap}',
  '.ln-tabs{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}',
  '.ln-spurbild{width:76px;height:46px;position:relative;display:block}',
  '.ln-spurbild i{position:absolute;border-radius:50%;filter:blur(.3px);box-shadow:0 0 6px currentColor}',
  '.ln-spurbild b{position:absolute;right:2px;top:9px;width:28px;height:28px;border-radius:50%;background:#000;box-shadow:0 0 0 3px rgba(255,255,255,.25)}',
  '.ln-klangbild{height:46px;display:flex;align-items:center;justify-content:center;font-size:30px}',
  '.ln-tab{display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 2px 7px;border:0;border-radius:16px;color:#fff;background:rgba(56,38,130,.95);box-shadow:0 4px 0 rgba(12,6,34,.6),inset 0 0 0 2px rgba(255,255,255,.08);' + F + 'font-size:14px;min-width:0;transition:transform .08s}',
  '.ln-tab:active{transform:translateY(3px)}',
  '.ln-tab .ln-sym{font-size:22px;line-height:1}',
  '.ln-tab>span:last-child{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.ln-tab.ln-an{background:linear-gradient(180deg,#ffe86b,#ffb21a);color:#4a1d00;box-shadow:0 4px 0 #c2570c}',
  '.ln-tab.ln-zufall{background:linear-gradient(180deg,#7cf0ad,#16a34a);color:#063d1a;box-shadow:0 4px 0 #15803d}',
  '.ln-optionen{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:9px}',
  '.ln-opt{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 4px 8px;border:0;border-radius:18px;color:#fff;background:rgba(56,38,130,.95);box-shadow:0 4px 0 rgba(12,6,34,.6),inset 0 0 0 2px rgba(255,255,255,.08);' + F + 'font-size:14.5px;min-width:0;transition:transform .08s}',
  '.ln-opt:active{transform:translateY(3px)}',
  '.ln-opt.ln-an{box-shadow:0 4px 0 #c2570c,inset 0 0 0 3px #ffd23f,0 0 16px rgba(255,210,63,.45)}',
  '.ln-opt>span:nth-child(2){max-width:100%;text-align:center;line-height:1.08;overflow-wrap:break-word}',
  '@media (max-width:380px){.ln-opt{font-size:13px}.ln-tab{font-size:13px}}',
  '.ln-opt small{font-family:system-ui,sans-serif;font-weight:800;font-size:12px;padding:2px 8px;border-radius:99px;background:rgba(255,255,255,.14);letter-spacing:0}',
  '.ln-opt small.ln-frei{background:rgba(74,222,128,.25)}',
  '.ln-opt small.ln-zu{background:rgba(255,210,63,.22);color:#ffe04a}',
  '.ln-farbklecks{width:46px;height:46px;border-radius:50%;box-shadow:inset 0 -4px 0 rgba(0,0,0,.2),0 0 0 3px rgba(255,255,255,.18)}',
  '.ln-musterbild{width:76px;height:38px;border-radius:10px;background-size:auto 100%;background-repeat:repeat-x;box-shadow:0 0 0 2px rgba(255,255,255,.18)}',
  '.ln-breitbild{width:46px;height:46px;border-radius:50%;background:#000;box-sizing:border-box}',
  '.ln-dekobild{height:46px;display:flex;align-items:center;justify-content:center;font-size:28px;letter-spacing:-4px}',
  '.ln-namefeld{width:100%;min-height:56px;padding:10px 16px;border:0;border-radius:16px;background:#fff;color:#2b1260;' + F + 'font-size:22px;-webkit-user-select:text;user-select:text;box-shadow:inset 0 3px 0 rgba(0,0,0,.12)}',
  '.ln-kaufleiste{position:sticky;bottom:0;z-index:3;display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:18px;background:linear-gradient(180deg,#4a36a8,#2e1f7a);box-shadow:0 -4px 18px rgba(0,0,0,.35),0 5px 0 #1b1150;font-weight:700}',
  '.ln-kaufleiste .ln-wachs{flex:1;min-width:0;line-height:1.3}',
  '.ln-kaufleiste.ln-ok{background:linear-gradient(180deg,#1f8a4c,#136237);box-shadow:0 5px 0 #0b4024}'
].join('\n');
function stilWerkstatt() { if (document.getElementById('ln-stil-werkstatt')) return; var s = document.createElement('style'); s.id = 'ln-stil-werkstatt'; s.textContent = CSS; document.head.appendChild(s); }

/* ======================= die Seite ======================= */
var TABS = [['farbe', '🎨', 'Color'], ['muster', '🌀', 'Diseño'], ['farbe2', '🖍️', '2.º color'], ['breite', '📏', 'Grosor'], ['leuchten', '💡', 'Brillo'], ['deko', '⭐', 'Adornos'], ['spur', '✨', 'Estela'], ['klang', '🔊', 'Sonido'], ['name', '🏷️', 'Nombre'], ['zufall', '🎲', 'Azar']];
var aktTab = 'farbe';
L.Werkstatt = function (S, P) {
  stilWerkstatt();
  var D = S.daten, K = L.Klang;
  D.lochBesitz = D.lochBesitz || {};
  var probe = Object.assign(L.lochStandard(), JSON.parse(JSON.stringify(D.loch || {})));     // alte Spielstände kennen Spur + Klang noch nicht
  function liste(art) { return ARTEN[art]; }
  function besitzt(art, id) {
    var o = finde(liste(art), id); if (!o) return false;
    if (o.preis === 0) return true;
    var besitzArt = art === 'farbe2' ? 'farbe' : art;
    return (D.lochBesitz[besitzArt] || []).indexOf(id) >= 0;
  }
  function offen() {
    var fehlt = [], gesehen = {};
    ['farbe', 'farbe2', 'muster', 'leuchten', 'deko', 'spur', 'klang'].forEach(function (art) {
      if (art === 'farbe2' && probe.muster === 'einfach') return;
      var id = probe[art], key = (art === 'farbe2' ? 'farbe' : art) + ':' + id;
      if (!besitzt(art, id) && !gesehen[key]) { gesehen[key] = 1; fehlt.push({ art: art === 'farbe2' ? 'farbe' : art, o: finde(liste(art), id) }); }
    });
    return fehlt;
  }
  function anzeigen() { S.vorschauLookSetzen(L.lookAus(probe)); }
  function speichernWennFrei() { if (!offen().length) { D.loch = JSON.parse(JSON.stringify(probe)); S.speichere(); } }

  function vorschauBild(art, o) {
    if (art === 'farbe' || art === 'farbe2') return h('span', { class: 'ln-farbklecks', style: { background: o.bild || o.css } });
    if (art === 'muster') {
      var c = document.createElement('canvas'); c.width = 128; c.height = 64;
      var f1 = finde(L.FARBEN, probe.farbe), f2 = finde(L.FARBEN, probe.farbe2);
      L.musterMalen(c.getContext('2d', { willReadFrequently: true }), 128, 64, o.id, f1.css, o.id === 'einfach' ? f1.css : f2.css);
      return h('span', { class: 'ln-musterbild', style: { 'background-image': 'url(' + c.toDataURL() + ')' } });
    }
    var fa = finde(L.FARBEN, probe.farbe);
    var rand = fa.id === 'schwarz' ? '#3a3a3a' : fa.css;
    if (art === 'breite') return h('span', { class: 'ln-breitbild', style: { border: Math.round(2 + o.b * 55) + 'px solid ' + rand } });
    if (art === 'leuchten') return h('span', { class: 'ln-breitbild', style: { border: '5px solid ' + rand, 'box-shadow': o.f ? '0 0 ' + Math.round(8 + o.f * 18) + 'px ' + Math.round(2 + o.f * 7) + 'px ' + rand : 'none' } });
    if (art === 'deko') return h('span', { class: 'ln-dekobild', text: o.zeichen || (o.emo.length > 1 ? o.emo.slice(0, 3).join('') : o.emo[0] + o.emo[0] + o.emo[0]) });
    if (art === 'spur') {          // kleines Bild: schwarzes Loch rechts, dahinter der Schweif
      if (!o.punkte.length) return h('span', { class: 'ln-dekobild', text: '✖️' });
      var punkte = [];
      for (var i = 0; i < 9; i++) { var g = 4 + i * 1.1, c = o.punkte[i % o.punkte.length]; punkte.push(h('i', { style: { left: (4 + i * 5.2) + 'px', top: (21 - g / 2 + Math.sin(i * 1.7) * 6) + 'px', width: g + 'px', height: g + 'px', background: c, color: c, opacity: (0.35 + i * 0.07).toFixed(2) } })); }
      return h('span', { class: 'ln-spurbild' }, punkte, h('b'));
    }
    if (art === 'klang') return h('span', { class: 'ln-klangbild', text: o.sym });
    return null;
  }
  function optKnopf(art, o) {
    var hat = besitzt(art, o.id), an = probe[art] === o.id;
    var b = h('button', { class: 'ln-opt' + (an ? ' ln-an' : ''), type: 'button' }, vorschauBild(art, o), h('span', { text: o.name }),
      h('small', { class: hat ? (o.preis ? '' : 'ln-frei') : 'ln-zu', text: an && hat ? '✓ Activo' : hat ? (o.preis ? '✓ Tuyo' : 'gratis') : '🪙 ' + o.preis }));
    b.addEventListener('click', function () {
      K.klick(); probe[art] = o.id;
      if (art === 'klang') { K.klangArt = o.id; [0, 1, 2, 3].forEach(function (i) { setTimeout(function () { K.schluck(0.15 + i * 0.12, null, 3 + i * 2); }, 120 + i * 190); }); }   // gleich mal anhören
      if (art === 'spur') spurZeigen(o.id);
      if (art === 'muster' && o.id !== 'einfach' && probe.farbe2 === probe.farbe) probe.farbe2 = probe.farbe === 'weiss' ? 'schwarz' : 'weiss';
      speichernWennFrei(); anzeigen(); baue();
    });
    return b;
  }
  /* Spur anprobieren: das Loch hinter der Seite zieht kurz einen Schweif (es fährt ja ohnehin herum) */
  function spurZeigen(id) {
    var M = S.motor, lo = S.vorschau && S.vorschau.du && S.vorschau.du.loch;
    if (!M || !lo || id === 'keine') return;
    for (var i = 0; i < 6; i++) (function (i) { setTimeout(function () { M.funken(lo.x, lo.z, lo.rSicht * 0.8, 5, 'spur_' + id); }, i * 120); })(i);
  }
  function zufall() {
    function eins(art) { var l = liste(art).filter(function (o) { return besitzt(art, o.id); }); return l[Math.floor(Math.random() * l.length)].id; }
    probe.farbe = eins('farbe'); probe.muster = eins('muster'); probe.breite = eins('breite'); probe.leuchten = eins('leuchten'); probe.deko = eins('deko'); probe.spur = eins('spur');
    do { probe.farbe2 = eins('farbe2'); } while (probe.farbe2 === probe.farbe && liste('farbe').length > 1);
    K.extra(); speichernWennFrei(); anzeigen(); baue();
  }

  var seiteEl = null;
  function baue() {
    var tabs = h('div', { class: 'ln-tabs' }, TABS.map(function (t) {
      var b = h('button', { class: 'ln-tab' + (t[0] === aktTab ? ' ln-an' : '') + (t[0] === 'zufall' ? ' ln-zufall' : ''), type: 'button' }, h('span', { class: 'ln-sym', text: t[1] }), h('span', { text: t[2] }));
      b.addEventListener('click', function () { if (t[0] === 'zufall') { zufall(); return; } K.klick(); aktTab = t[0]; baue(); });
      return b;
    }));
    var inhalt;
    if (aktTab === 'name') {
      var feld = h('input', { class: 'ln-namefeld', type: 'text', maxlength: '12', placeholder: 'Tu nombre', value: probe.name || '', 'aria-label': 'Nombre de tu agujero' });
      feld.addEventListener('input', function () { probe.name = feld.value.replace(/[<>]/g, '').slice(0, 12); D.loch = D.loch || L.lochStandard(); D.loch.name = probe.name; S.speichere(); });
      feld.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') feld.blur(); });
      inhalt = h('div', { class: 'ln-karte' }, h('h3', { text: '🏷️ ¿Cómo se llama tu agujero?' }), feld,
        h('p', { class: 'ln-hinweis', style: { 'margin-top': '8px' }, text: 'El nombre aparece sobre tu agujero en los duelos y en la clasificación. Vacío = «Tú».' }));
    } else {
      var art = aktTab;
      var titel = { farbe: 'Color del borde', muster: 'Diseño del borde', farbe2: 'Segundo color del diseño', breite: '¿Qué grosor tiene el borde?', leuchten: '¿Quieres que el borde brille?', deko: 'Adornos alrededor del agujero', spur: 'Estela brillante tras el agujero', klang: '¿Cómo suena al tragar?' }[art];
      var hinweis = art === 'farbe2' && probe.muster === 'einfach' ? h('p', { class: 'ln-hinweis', text: '💡 El segundo color se ve cuando eliges un diseño.' }) :
        art === 'spur' ? h('p', { class: 'ln-hinweis', text: '💡 La estela brilla detrás de tu agujero mientras se mueve.' }) :
        art === 'klang' ? h('p', { class: 'ln-hinweis', text: '🔊 Tócalo y lo oirás al instante.' }) : null;
      inhalt = h('div', { class: 'ln-karte' }, h('h3', { text: titel }), hinweis, h('div', { class: 'ln-optionen' }, liste(art).map(function (o) { return optKnopf(art, o); })));
    }
    // Kaufen-Leiste: was ist angezogen, aber noch nicht gekauft?
    var fehlt = offen(), preis = fehlt.reduce(function (a, f) { return a + f.o.preis; }, 0), leiste;
    if (fehlt.length) {
      var reicht = D.taler >= preis;
      leiste = h('div', { class: 'ln-kaufleiste' },
        h('div', { class: 'ln-wachs' }, h('div', { text: '👀 Probando: ' + fehlt.map(function (f) { return f.o.name; }).join(', ') }),
          h('small', { style: { opacity: '.85' }, text: reicht ? '¿Te gusta? ¡Cómpralo!' : 'Te faltan ' + (preis - D.taler) + ' 🪙: ¡juega unos niveles!' })),
        reicht ? L.knopf('🪙', String(preis), function () {
          D.taler -= preis;
          fehlt.forEach(function (f) { (D.lochBesitz[f.art] = D.lochBesitz[f.art] || []).push(f.o.id); });
          var alt = JSON.stringify(D.loch); D.loch = JSON.parse(JSON.stringify(probe)); S.speichere();
          K.trara(false); L.konfetti(S.wurzel, 36);
          S.toast('🎉 ¡Comprado! ¡Tu agujero se ve genial!', '↩ Deshacer', function () {
            D.taler += preis; fehlt.forEach(function (f) { var l = D.lochBesitz[f.art], i = l.indexOf(f.o.id); if (i >= 0) l.splice(i, 1); });
            D.loch = JSON.parse(alt); probe = JSON.parse(alt); S.speichere(); anzeigen(); baue();
          });
          baue();
        }, 'ln-gruen ln-klein') : L.knopf('↩', 'Quitar', function () { probe = JSON.parse(JSON.stringify(D.loch)); anzeigen(); baue(); }, 'ln-klein'));
    } else leiste = h('div', { class: 'ln-kaufleiste ln-ok' }, h('div', { class: 'ln-wachs', text: '✓ Guardado: ¡ahora vas así!' }),
      L.knopf('↩', 'Clásico', function () {
        var alt = JSON.stringify(D.loch); var name = probe.name; probe = L.lochStandard(); probe.name = name; D.loch = JSON.parse(JSON.stringify(probe)); S.speichere(); anzeigen(); baue();
        S.toast('Otra vez negro clásico.', '↩ Deshacer', function () { D.loch = JSON.parse(alt); probe = JSON.parse(alt); S.speichere(); anzeigen(); baue(); });
      }, 'ln-klein'));
    var schau = h('div', { class: 'ln-schaufenster ln-kamziel' },h('span', { text: '👀 Así se ve tu agujero' }));
    var neu = P.seite('Mi agujero', zurueck, [schau, tabs, inhalt, leiste], 'ln-werkstatt-seite');
    var alteScroll = seiteEl ? seiteEl.scrollTop : 0;
    if (seiteEl) { neu.querySelector('.ln-spalte').classList.remove('ln-ein'); }
    S.zeige(neu, 'werkstatt'); seiteEl = neu; neu.scrollTop = alteScroll;
  }
  function zurueck() { K.klangArt = (D.loch && D.loch.klang) || 'standard'; P.start(); }   // nur probegehört, nicht gekauft → wieder der eigene Klang
  baue();
  S.kamera(0.45, 0.3);
  anzeigen();
};
})();
/* 🕳️ Loch Nimmersatt – Teil 9c: 📒 Sticker-Album.
   Jedes Ding, das man frisst, klebt als kleines 3D-Bild im Album. Fehlende sieht man als Schatten.
   Ist eine Seite voll, gibt es einmal 50 Taler. Die Bilder werden erst gemalt, wenn man sie sieht. */
(function () {
'use strict';
var L = window.LochTeile, h = L.h;

/* Namen für jedes Ding (Einzahl) */
var NAME = {
  kirsche: 'Cereza', beere: 'Arándano', erdbeere: 'Fresa', traube: 'Uvas', apfel: 'Manzana', birne: 'Pera', orange: 'Naranja', zitrone: 'Limón',
  pfirsich: 'Melocotón', kiwi: 'Kiwi', banane: 'Plátano', ananas: 'Piñas', melone: 'Sandía', honigmelone: 'Melón', kokosnuss: 'Coco',
  karotte: 'Zanahoria', kohl: 'Repollo', kuerbis: 'Calabaza', mais: 'Mazorcas', riesenmelone: 'Sandía gigante', riesenkuerbis: 'Calabaza gigante',
  bonbon: 'Caramelo', lolli: 'Piruleta', gummibaer: 'Ositos de goma', donut: 'Donut', cupcake: 'Cupcakes', keks: 'Galleta', schokoriegel: 'Barras de chocolate',
  zuckerstange: 'Bastón de caramelo', eistuete: 'Helado', marshmallow: 'Malvavisco', makrone: 'Macaron', muffin: 'Muffin', kuchen: 'Pasteles',
  zuckerwatte: 'Algodón de azúcar', lollibaum: 'Árbol de piruletas', eisturm: 'Torre de helado', schokobrunnen: 'Fuente de chocolate', riesentorte: 'Pastel gigante',
  auto: 'Auto', kleinwagen: 'Auto pequeño', taxi: 'Taxi', lieferwagen: 'Camionetas', bus: 'Autobús', lkw: 'Camión', feuerwehr: 'Camión de bomberos',
  traktor: 'Tractor', maehdrescher: 'Cosechadora', anhaenger: 'Remolque', eiswagen: 'Camión de helados', boot: 'Barco', roller: 'Moto', fahrrad: 'Bicicleta',
  schubkarre: 'Carretilla',
  haus_rot: 'Casa roja', haus_grau: 'Casa gris', haus_braun: 'Casa marrón', reihenhaus: 'Casa adosada', laden: 'Tienda', kiosk: 'Quiosco',
  gartenhaus: 'Caseta de jardín', strandhuette: 'Caseta de playa', bauernhaus: 'Casa de campo', scheune: 'Granero', huehnerstall: 'Gallinero',
  lebkuchenhaus: 'Casita de jengibre', kirche: 'Iglesia', schule: 'Escuela', feuerwache: 'Estación de bomberos', tankstelle: 'Gasolinera', buero: 'Edificio de oficinas',
  buero_hoch: 'Torre de oficinas', hochhaus: 'Edificio alto', wolkenkratzer: 'Rascacielos', rundturm: 'Torre redonda', parkhaus: 'Estacionamiento', rathaus: 'Alcaldía',
  stadion: 'Estadio', silo: 'Silo', wasserturm: 'Torre de agua', leuchtturm: 'Faro', fernsehturm: 'Torre de televisión',
  baum: 'Árbol', obstbaum: 'Árbol frutal', tanne: 'Abeto', palme: 'Palmera', busch: 'Arbusto', hecke: 'Seto', blume: 'Flor', pilz: 'Hongo', stein: 'Piedra',
  muschel: 'Concha', seestern: 'Estrella de mar', heuballen: 'Fardos de heno',
  baustein: 'Bloque', bauklotz: 'Bloque de madera', buntstift: 'Lápiz de color', murmel: 'Canica', wuerfel: 'Dados', kreisel: 'Trompos', buch: 'Libro',
  puzzleteil: 'Pieza de puzle', kissen: 'Cojín', stuhl: 'Silla', tisch: 'Mesa', spielkiste: 'Caja de juguetes', regal: 'Estante', bett: 'Cama',
  schrank: 'Armario', stehlampe: 'Lámpara de pie', globus: 'Globo terráqueo', trommel: 'Tambor', roboter: 'Robots', bauturm: 'Torre de bloques', spielburg: 'Castillo de juguete',
  ball: 'Pelota', sitzsack: 'Puf', spielzelt: 'Carpa de juegos', puppenhaus: 'Casa de muñecas', baellebad: 'Piscina de pelotas',
  ziegel: 'Ladrillos', palette: 'Palé', ziegelstapel: 'Pila de ladrillos', absperrung: 'Barrera', rohr: 'Tubo', kabeltrommel: 'Carrete de cable',
  sandhaufen: 'Montón de arena', werkzeugkiste: 'Caja de herramientas', helm: 'Casco', dixi: 'Baño portátil', bauwagen: 'Caseta de obra', container: 'Contenedor',
  rohbau: 'Edificio en obras', kran: 'Grúa', leitkegel: 'Cono', bagger: 'Excavadora', radlader: 'Cargadora', walze: 'Apisonadora', betonmischer: 'Mezcladora',
  riesenbagger: 'Excavadora gigante',
  mondstein: 'Roca lunar', kristall: 'Cristal', frachtkiste: 'Caja de carga', tank: 'Tanque', satschuessel: 'Antena parabólica', solarpanel: 'Panel solar',
  rover: 'Auto lunar', rakete: 'Cohete', ufo: 'Ovni', landefaehre: 'Módulo lunar', meteorit: 'Meteorito', mondbasis: 'Base lunar', sternwarte: 'Observatorio',
  riesenrakete: 'Cohete gigante',
  plaetzchen: 'Galletas navideñas', lebkuchenherz: 'Corazón de jengibre', christbaumkugel: 'Bola de Navidad', kerze: 'Vela', paeckchen: 'Regalos', tasse: 'Taza',
  schneehaufen: 'Montón de nieve', schlitten: 'Trineos', schneemann: 'Muñeco de nieve', christbaum: 'Árbol de Navidad', marktstand: 'Puesto del mercado',
  karussell: 'Carrusel', pyramide: 'Pirámide navideña', weihnachtsstern: 'Estrella de Navidad', riesenbaum: 'Árbol de Navidad gigante',
  muenze: 'Moneda', muenzstapel: 'Pila de monedas', edelstein: 'Gema', goldbarren: 'Lingotes de oro', barrenstapel: 'Pila de lingotes', pokal: 'Trofeo',
  krone: 'Corona', schatztruhe: 'Cofre del tesoro', offenetruhe: 'Cofre abierto', schatzhaufen: 'Montón de tesoros', vase: 'Jarrón', saeule: 'Columna', thron: 'Trono',
  riesentruhe: 'Cofre del tesoro gigante',
  schirm: 'Sombrilla', klappstuhl: 'Silla plegable', eimer: 'Baldes', schaufel: 'Pala', flipflop: 'Chancla', sandburg: 'Castillo de arena',
  surfbrett: 'Tabla de surf', strandkorb: 'Silla de playa', liege: 'Tumbona', rettungsturm: 'Torre salvavidas', kuehlbox: 'Nevera portátil',
  zaun: 'Valla', bank: 'Banco', laterne: 'Farol', hydrant: 'Hidrante', muelltonne: 'Basurero', briefkasten: 'Buzón', parkuhr: 'Parquímetro',
  ampel: 'Semáforo', schild: 'Señal', telefonzelle: 'Cabina telefónica', blumenkuebel: 'Macetero', werbetafel: 'Cartel', haltestelle: 'Parada de autobús',
  brunnen: 'Fuente', denkmal: 'Monumento',
  kartoffelsack: 'Saco de papas', milchkanne: 'Cántaro de leche', holzkiste: 'Caja de madera', fass: 'Barril', heukiste: 'Caja de heno', windrad: 'Molino de viento',
  ziehbrunnen: 'Pozo', gieskanne: 'Regadera',
  blumentopf: 'Maceta', becher: 'Vaso', flasche: 'Botella', teller: 'Plato', korb: 'Cesta', picknicktisch: 'Mesa de pícnic',
  rutsche: 'Tobogán', schaukel: 'Columpio', wippe: 'Balancín', federwippe: 'Caballito de resorte', sandkasten: 'Arenero', klettergeruest: 'Juego para trepar',
  trampolin: 'Cama elástica', drehscheibe: 'Giratorio', tischtennis: 'Mesa de ping-pong', spielhaus: 'Casita', kreide: 'Tiza',
  foermchen: 'Moldes de arena', frisbee: 'Disco volador', bobbycar: 'Carrito', drachen: 'Cometas', riesenturm: 'Torre de escalada gigante',
  dose: 'Lata', milchtuete: 'Cartón de leche', brot: 'Pan', kaese: 'Queso', muesli: 'Cereales', eierkarton: 'Cartón de huevos', joghurt: 'Yogur',
  klopapier: 'Papel higiénico', einkaufskorb: 'Cesta de compras', einkaufswagen: 'Carrito de compras', getraenkekiste: 'Caja de bebidas', aufsteller: 'Cartel de ofertas',
  obststand: 'Puesto de fruta', kuehltruhe: 'Congelador', kasse: 'Caja', regal_markt: 'Estante del súper', riesenwagen: 'Carrito gigante',
  brezel: 'Pretzel', zeitung: 'Periódico', koffer: 'Maletas', gepaeckwagen: 'Carrito de equipaje', fahrkartenautomat: 'Máquina de boletos', bahnhofsuhr: 'Reloj de estación',
  signal: 'Semáforo de tren', prellbock: 'Tope de vía', gueterwagen: 'Vagones de carga', kesselwagen: 'Vagón cisterna', holzwagen: 'Vagón de madera', dampflok: 'Locomotora de vapor',
  triebwagen: 'Tren regional', stellwerk: 'Puesto de señales', wasserturm: 'Torre de agua', bahnhofsgebaeude: 'Edificio de la estación', riesenlok: 'Locomotora gigante',
  popcorn: 'Palomitas', liebesapfel: 'Manzana de caramelo', luftballon: 'Globo', windraedchen: 'Molinillos', troete: 'Corneta', pupskissen: 'Cojín de pedos',
  autoscooter: 'Autos chocones', bande: 'Barrera de autos chocones', bimmellok: 'Locomotora del trencito', bimmelwagen: 'Vagón del trencito', zuckerbude: 'Puesto de algodón de azúcar', rummeltor: 'Entrada de la feria', rummelbude: 'Puesto de dulces', losbude: 'Puesto de rifas', dosenwerfen: 'Tiro a las latas',
  gluecksradstand: 'Puesto de la ruleta', popcornwagen: 'Carrito de palomitas', wohnwagen: 'Caravana', kettenkarussell: 'Sillas voladoras', riesenrad: 'Noria'
};
L.dingName = function (k) { return NAME[k] || k; };
L.dingNamenNeu = function (neu) { for (var k in neu) NAME[k] = neu[k]; };   // Namen aus anderen Teilen (z. B. 🎉 Große Sause)

/* Seiten des Albums = Sorten; was keine Sorte hat, kommt nach „Sonstiges“ */
var VOLL_BONUS = 50;
L.albumSeiten = function () {
  var seiten = [], drin = {};
  Object.keys(L.SORTEN).forEach(function (s) {
    var keys = L.SORTEN[s].keys.split(' ').filter(function (k) { return L.TYPEN[k] && !drin[k]; });
    keys.forEach(function (k) { drin[k] = 1; });
    if (keys.length) seiten.push({ id: s, sym: L.SORTEN[s].sym, name: L.SORTEN[s].name, keys: keys });
  });
  var rest = Object.keys(L.TYPEN).filter(function (k) { return !drin[k] && k.indexOf('x_') !== 0 && !L.TYPEN[k].extra; });
  if (rest.length) seiten.push({ id: 'sonst', sym: '📦', name: 'Otros', keys: rest });
  return seiten;
};

/* ---------- Kleine 3D-Bilder (eigene Mini-Bühne, wird nach Gebrauch wieder abgebaut) ---------- */
var bilder = {}, wartend = [], warteFn = {}, B = null, aufraeumT = 0, GROESSE = 112;
function buehne() {
  if (B) return B;
  var T = window.THREE, c = document.createElement('canvas'); c.width = c.height = GROESSE;
  var r = new T.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.setSize(GROESSE, GROESSE, false); r.setClearColor(0x000000, 0);
  r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.NeutralToneMapping;
  var sz = new T.Scene();
  sz.add(new T.HemisphereLight(0xf4f8ff, 0x8a7d70, 2.1));
  var sonne = new T.DirectionalLight(0xfff4e0, 2.3); sonne.position.set(3, 6, 5); sz.add(sonne);
  var hinten = new T.DirectionalLight(0xbfd8ff, 0.8); hinten.position.set(-4, 2, -3); sz.add(hinten);
  var kam = new T.PerspectiveCamera(28, 1, 0.01, 2000);
  // wie im Spiel: Einfärben (extra.z), Leuchten (extra.w), Rauheit/Metall je Teil (mat)
  var uTint = { value: new T.Color(0xffffff) };
  var mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05 });
  mat.onBeforeCompile = function (sh) {
    sh.uniforms.uTint = uTint;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 extra;\nattribute vec2 mat;\nuniform vec3 uTint;\nvarying vec2 vMat;\nvarying float vLeucht;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= mix( vec3( 1.0 ), uTint, extra.z );\nvMat = mat;\nvLeucht = extra.w;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vMat;\nvarying float vLeucht;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vMat.x > 0.0 ? vMat.x : 0.6;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = min( vMat.y, 0.35 );')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vLeucht * 0.45;');
  };
  mat.customProgramCacheKey = function () { return 'loch-sticker-1'; };
  var leer = new T.BufferGeometry(), mesh = new T.Mesh(leer, mat); sz.add(mesh);
  B = { T: T, c: c, r: r, sz: sz, kam: kam, mesh: mesh, leer: leer, tint: uTint.value };
  return B;
}
function malen(key) {
  var typ = L.TYPEN[key]; if (!typ) return '';
  var b = buehne(), T = b.T;
  if (b.r.getContext().isContextLost()) { abbauen(true); b = buehne(); }        // Handy hat die Mini-Bühne weggeräumt → neu
  // eigene Kopie der Form: die Spiel-Formen bleiben unberührt, die Kopie wird gleich wieder weggeworfen
  var f = L.geometrieFrisch(typ), geo = f.geteilt ? f.geo.clone() : f.geo;
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  if (!geo.boundingBox) geo.computeBoundingBox();
  var bb = geo.boundingBox, mitte = new T.Vector3(), gr = new T.Vector3(); bb.getCenter(mitte); bb.getSize(gr);
  b.mesh.geometry = geo; b.mesh.rotation.set(0, -0.55, 0);
  b.tint.set(typ.farben && typ.farben.length ? typ.farben[0] : 0xffffff);
  var rad = Math.max(gr.x, gr.y, gr.z) * 0.62 + 0.0001, flach = gr.y < Math.max(gr.x, gr.z) * 0.35;
  var dir = new T.Vector3(0.75, flach ? 1.25 : 0.62, 1.15).normalize(), dist = rad / Math.sin(b.kam.fov * Math.PI / 360) * 1.02;
  b.kam.position.copy(mitte).addScaledVector(dir, dist); b.kam.lookAt(mitte);
  b.kam.near = dist * 0.05; b.kam.far = dist * 4; b.kam.updateProjectionMatrix();
  b.r.render(b.sz, b.kam);
  var lost = b.r.getContext().isContextLost(), url = '';
  if (!lost) { try { url = b.c.toDataURL('image/webp', 0.86); } catch (e) { url = b.c.toDataURL(); } }
  b.mesh.geometry = b.leer;
  geo.dispose();                               // Kopie weg (gibt auch den Platz in der Mini-Bühne frei)
  return lost ? '' : url;
}
/* Warteschlange: ein Bild pro Bildschirm-Takt, damit nichts ruckelt; Bilder, die keiner mehr sieht, fallen raus */
var laeuft = false;
function abarbeiten() {
  laeuft = false;
  var t0 = performance.now();
  while (wartend.length && performance.now() - t0 < 6) {
    var k = wartend.shift(), els = (warteFn[k] || []).filter(function (el) { return el.isConnected; });
    delete warteFn[k];
    if (!els.length) continue;                 // Seite schon verlassen → nicht malen
    if (!bilder[k]) { try { var u = malen(k); if (u) bilder[k] = u; } catch (e) { abbauen(true); } }
    if (bilder[k]) els.forEach(function (el) { el.src = bilder[k]; });
    break;                                     // höchstens ein neues Bild je Takt
  }
  if (wartend.length) { laeuft = true; requestAnimationFrame(abarbeiten); }
  else { clearTimeout(aufraeumT); aufraeumT = setTimeout(abbauen, 4000); }
}
function abbauen(sofort) {
  if (!B || (wartend.length && !sofort)) return;
  try { B.r.dispose(); B.r.forceContextLoss(); } catch (e) { /* egal */ }
  B = null;
}
function anstellen(key, el) {
  if (bilder[key]) { el.src = bilder[key]; return; }
  (warteFn[key] = warteFn[key] || []).push(el);
  if (wartend.indexOf(key) < 0) wartend.push(key);
  if (!laeuft) { laeuft = true; requestAnimationFrame(abarbeiten); }
}
/* ein <img>, das sein Bild bekommt, sobald es zu sehen ist */
var beobachter = null;
function bildEl(key, klasse) {
  var img = h('img', { class: klasse, alt: '', draggable: 'false' });
  img.dataset.k = key;
  if (bilder[key]) img.src = bilder[key];
  else if (window.IntersectionObserver) {
    if (!beobachter) beobachter = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (!e.isIntersecting) return; beobachter.unobserve(e.target); anstellen(e.target.dataset.k, e.target); });
    }, { rootMargin: '200px' });
    beobachter.observe(img);
  } else anstellen(key, img);
  return img;
}
L.albumAufraeumen = function () { if (beobachter) { beobachter.disconnect(); beobachter = null; } };
L.stickerEl = bildEl;

/* ---------- Die Album-Seite: oben „🎁 Alles abholen“, darunter zwei Reiter (🎯 Aufgaben & Ziele | 📒 Sticker) ---------- */
function tl(D, n) { return L.talerMal ? L.talerMal(D, n) : n; }        // Belohnungen wachsen mit (spätere Level + Ausbau)
/* was gerade abgeholt werden kann – nur zählen, nichts verändern */
function abholbar(D) {
  var n = 0, summe = 0, seiten = 0, w = D.woche ? L.wocheAufgaben(D) : [];
  w.forEach(function (a) { if (a.fertig && !a.abgeholt) { n++; summe += tl(D, WOCHE_TALER); } });
  if (w.length && w.every(function (a) { return a.fertig; }) && !D.woche.alle) { n++; summe += tl(D, WOCHE_ALLE); }
  L.ZIELE.forEach(function (z) { var s = zielStand(D, z); for (var i = s.ab; i < s.erreicht; i++) { n++; summe += tl(D, STUFE_TALER[i]); } });
  L.albumSeiten().forEach(function (s) { if (!(D.albumVoll || {})[s.id] && s.keys.every(function (k) { return (D.album || {})[k]; })) { n++; seiten++; summe += tl(D, VOLL_BONUS); } });
  return { n: n, summe: summe, ziele: n - seiten, seiten: seiten };
}
L.albumAbholZahl = function (D) { return abholbar(D).n; };
/* 🎁 alles auf einmal abholen */
function allesAbholen(S) {
  var D = S.daten, summe = 0, n = 0; D.ziele = D.ziele || {}; D.albumVoll = D.albumVoll || {};
  if (D.woche) {
    L.wocheAufgaben(D).forEach(function (a) { if (a.fertig && !a.abgeholt) { D.woche.ab[a.id] = 1; summe += tl(D, WOCHE_TALER); n++; } });
    if (L.wocheAufgaben(D).every(function (a) { return a.abgeholt; }) && !D.woche.alle) { D.woche.alle = true; summe += tl(D, WOCHE_ALLE); n++; }
  }
  L.ZIELE.forEach(function (z) { var s = zielStand(D, z); while (s.ab < s.erreicht) { summe += tl(D, STUFE_TALER[s.ab]); s.ab++; D.ziele[z.id] = s.ab; n++; } });
  L.albumSeiten().forEach(function (s) { if (!D.albumVoll[s.id] && s.keys.every(function (k) { return D.album[k]; })) { D.albumVoll[s.id] = S.heute(); summe += tl(D, VOLL_BONUS); n++; } });
  D.taler += summe; S.speichere();
  return { n: n, summe: summe };
}

L.Album = function (S, P, merken) {
  var D = S.daten; D.album = D.album || {}; D.albumVoll = D.albumVoll || {};
  var alteSeite = S.wurzel.querySelector('.ln-seite'), y = merken && alteSeite ? alteSeite.scrollTop : 0;
  L.albumAufraeumen();                         // alte Bildchen nicht weiter beobachten
  var seiten = L.albumSeiten(), alle = 0, hat = 0;
  seiten.forEach(function (s) { alle += s.keys.length; s.hat = s.keys.filter(function (k) { return D.album[k]; }).length; hat += s.hat; });
  var neuJetzt = D.albumNeu || 0; D.albumNeu = 0; S.speichere();
  var ab = abholbar(D);
  if (!S._albumTab) S._albumTab = ab.ziele ? 'ziele' : 'sticker';
  var tab = S._albumTab;
  function neuZeichnen() { L.Album(S, P, true); }

  var kopf = h('div', { class: 'ln-karte ln-album-kopf' },
    h('div', { class: 'ln-album-zahl' }, h('b', { text: hat }), h('span', { text: ' de ' + alle + ' stickers' })),
    h('i', { class: 'ln-a-balken ln-album-balken' }, h('i', { style: { width: Math.round(hat / alle * 100) + '%' } })),
    neuJetzt ? h('div', { class: 'ln-album-neu', text: '🆕 ' + neuJetzt + (neuJetzt === 1 ? ' sticker nuevo' : ' stickers nuevos') + ' desde la última vez' }) : null);
  var abholK = ab.n ? h('div', { class: 'ln-karte ln-alles-karte' },
    h('div', { class: 'ln-alles-text' }, h('span', { class: 'ln-alles-sym', text: '🎁' }),
      h('span', null, h('b', { text: ab.n === 1 ? '¡Te espera 1 premio!' : ab.n + ' premios te esperan!' }), h('small', { text: 'Recógelo todo con un toque' }))),
    L.knopf('🎁', 'Recoger todo: +' + L.kurz(ab.summe) + ' 🪙', function () {
      var r = allesAbholen(S); L.Klang.muenze(); L.Klang.trara(false);
      try { L.konfetti(S.wurzel, 35); } catch (e) { /* egal */ }
      S.toast('🎉 ' + r.n + (r.n === 1 ? ' premio' : ' premios') + ' recogidos: +' + L.kurz(r.summe) + ' monedas!');
      L.Album(S, P);
    }, 'ln-haupt ln-gold ln-breit ln-glanz')) : null;
  var reiter = h('div', { class: 'ln-reiter' }, [['ziele', '🎯', 'Tareas y metas', null, ab.ziele], ['sticker', '📒', 'Stickers', hat + '/' + alle, ab.seiten]].map(function (r) {
    var b = h('button', { class: 'ln-reiter-k' + (tab === r[0] ? ' ln-an' : ''), type: 'button' }, h('span', { class: 'ln-sym', text: r[1] }), h('span', { text: r[2] }),
      r[3] ? h('b', { class: 'ln-reiter-zahl', text: r[3] }) : null, r[4] ? h('b', { class: 'ln-punkt', text: String(r[4]) }) : null);
    b.addEventListener('click', function () { if (S._albumTab === r[0]) return; L.Klang.klick(); S._albumTab = r[0]; L.Album(S, P); });
    return b;
  }));
  var teile = [kopf, abholK, reiter];

  if (tab === 'ziele') teile = teile.concat(L.zieleKarten(S, P, neuZeichnen));      // 📅 Woche + 🏆 Große Ziele
  else {
    teile.push(h('p', { class: 'ln-hinweis', style: { 'text-align': 'center' }, text: 'Todo lo que comes se pega aquí como sticker. Si llenas una página, ¡ganas ' + L.kurz(tl(D, VOLL_BONUS)) + ' monedas!' }));
    var spruenge = h('div', { class: 'ln-album-sprung' });
    teile.push(spruenge);
    seiten.forEach(function (s) {
      var voll = s.hat === s.keys.length, abgeholt = !!D.albumVoll[s.id];
      var sp = h('button', { class: 'ln-album-chip' + (voll ? ' ln-voll' : ''), type: 'button' }, s.sym + ' ', h('b', { text: s.hat + '/' + s.keys.length }));
      spruenge.appendChild(sp);
      var raster = h('div', { class: 'ln-sticker-raster' });
      s.keys.forEach(function (k) {
        var n = D.album[k] || 0, boss = !!(L.TYPEN[k] && L.TYPEN[k].boss);
        var el = h('button', { class: 'ln-sticker' + (n ? '' : ' ln-fehlt') + (boss ? ' ln-boss-st' : ''), type: 'button' },
          bildEl(k, 'ln-st-bild'),
          h('span', { class: 'ln-st-name', lang: 'de', text: n ? L.dingName(k) : '???' }),
          n ? h('b', { class: 'ln-st-zahl', text: '×' + L.kurz(n) }) : null,
          boss ? h('i', { class: 'ln-st-krone', text: '👑' }) : null);
        el.addEventListener('click', function () {
          L.Klang.klick();
          if (n) S.toast((boss ? '👑 ' : '') + L.dingName(k) + ' – ¡ya van ' + L.zahl(n) + '×!');
          else S.toast('❓ Aún no tienes este sticker. ' + (boss ? '¡Devora el objeto gigante!' : '¡Come uno y se pegará aquí!'));
        });
        raster.appendChild(el);
      });
      var bonus = null;
      if (voll && !abgeholt) bonus = L.knopf('🎁', '¡Página llena! Recoge ' + L.kurz(tl(D, VOLL_BONUS)) + ' monedas', function () {
        var t = tl(D, VOLL_BONUS); D.albumVoll[s.id] = S.heute(); D.taler += t; S.speichere(); L.Klang.trara(true);
        try { L.konfetti(S.wurzel, 60); } catch (e) { /* egal */ }
        S.toast('🎉 ' + L.kurz(t) + ' monedas: ¡página «' + s.name + '» completa!'); neuZeichnen();
      }, 'ln-haupt ln-gold ln-breit');
      var karte = h('div', { class: 'ln-karte ln-album-seite' + (voll ? ' ln-voll' : '') },
        h('h3', null, s.sym + ' ' + s.name, h('span', { class: 'ln-album-stand', text: voll ? (abgeholt ? '✓ llena' : '✓ ¡llena!') : s.hat + ' / ' + s.keys.length })),
        raster, bonus);
      sp.addEventListener('click', function () { L.Klang.klick(); karte.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
      teile.push(karte);
    });
  }
  S.zeige(P.seite('Álbum de stickers', P.start, teile, 'ln-menue'), 'album');
  if (merken) {
    var neu = S.wurzel.querySelector('.ln-seite'), sp2 = neu && neu.querySelector('.ln-spalte');
    if (sp2) sp2.classList.remove('ln-ein');        // beim Neu-Zeichnen nicht wieder alles hereinhüpfen lassen
    if (neu && y) neu.scrollTop = y;
  }
};
L.albumAbholbar = function (D) {
  return L.albumSeiten().some(function (s) { return !(D.albumVoll || {})[s.id] && s.keys.every(function (k) { return (D.album || {})[k]; }); }) ||
    L.ZIELE.some(function (z) { return zielStand(D, z).abholbar; }) || wocheAbholbar(D);
};

/* ---------- 🏆 Große Ziele: Sammelziele für lange Zeit, jede Stufe bringt eine Sonder-Karte + Taler ---------- */
var STUFE_SYM = ['🥉', '🥈', '🥇', '💎'], STUFE_TALER = [20, 40, 80, 150];
function st(D) { return D.stat || {}; }
function sternSumme(D) { var n = 0; Object.keys(D.sterne || {}).forEach(function (k) { n += D.sterne[k]; }); return n; }
L.ZIELE = [
  { id: 'durch', sym: '💥', name: 'Rompecercas', text: 'Cercas rotas en total', stufen: [1, 10, 50, 200], wert: function (D) { return st(D).durchbrueche || 0; } },
  { id: 'zwei', sym: '🏙️', name: 'Doble cerca rota', text: 'Cercas rotas en UNA partida: ¿llegas a 2?', stufen: [2, 3, 5], wert: function (D) { return st(D).maxRinge || 0; } },
  { id: 'mega', sym: '👑', name: 'Megagigantes', text: 'Megagigantes devorados tras la cerca', stufen: [1, 5, 25], wert: function (D) { return st(D).megaRiesen || 0; } },
  { id: 'gross', sym: '🕳️', name: 'Agujero gigante', text: 'Tu agujero más grande', stufen: [25, 50, 125, 250], meter: true, wert: function (D) { return st(D).groesste || 0; } },
  { id: 'sachen', sym: '🍽️', name: 'Glotón', text: 'cosas comidas', stufen: [1000, 10000, 50000, 200000], wert: function (D) { return st(D).gefressen || 0; } },
  { id: 'sterne', sym: '⭐', name: 'Coleccionista de estrellas', text: 'Estrellas en el mapa de niveles', stufen: [30, 90, 200, 400], wert: sternSumme },
  { id: 'wuerze', sym: '🌶️', name: 'Maestro del picante', text: 'Toques distintos superados con estrella', stufen: [3, 6], wert: function (D) { return Object.keys(st(D).wuerzen || {}).length; } },
  { id: 'arten', sym: '🧭', name: 'Aventurero', text: 'Modos de juego con 3 estrellas', stufen: [1, 2, 4], wert: function (D) { var a = st(D).arten || {}; return Object.keys(a).filter(function (k) { return a[k].sterne >= 3; }).length; } }
];
function zielStand(D, z) {
  var ab = (D.ziele || {})[z.id] || 0, w = z.wert(D), erreicht = 0;
  z.stufen.forEach(function (s) { if (w >= s) erreicht++; });
  return { ab: ab, wert: w, erreicht: erreicht, abholbar: erreicht > ab, naechste: z.stufen[Math.min(ab, z.stufen.length - 1)], fertig: ab >= z.stufen.length };
}
function zahlText(z, n) { return z.meter ? L.meter(n) : L.zahl(n); }

/* ---------- 📅 Wochen-Aufgaben: jede Woche 3 neue, jede bringt Taler (alle 3 = Extra-Bonus) ---------- */
var WOCHE = [
  { id: 'level', sym: '🗺️', ab: 1, n: [4, 6, 8], text: function (n) { return 'Logra ' + n + ' niveles'; } },
  { id: 'sachen', sym: '🍽️', ab: 1, n: [1500, 3000, 5000], text: function (n) { return 'Come ' + L.zahl(n) + ' cosas'; } },
  { id: 'sterne', sym: '⭐', ab: 1, n: [8, 14, 20], text: function (n) { return 'Consigue ' + n + ' estrellas'; } },
  { id: 'riesen', sym: '👑', ab: 1, n: [2, 4, 6], text: function (n) { return '¡Devora ' + n + ' gigantes!'; } },
  { id: 'duell', sym: '⚔️', ab: 1, n: [1, 2, 3], text: function (n) { return n === 1 ? 'Gana un duelo de agujeros' : 'Gana ' + n + ' duelos de agujeros'; } },
  { id: 'durch', sym: '💥', ab: 4, n: [2, 4, 6], text: function (n) { return 'Logra ' + n + ' cercas rotas'; } },
  { id: 'stadt', sym: '🏙️', ab: 7, n: [1, 2, 3], text: function (n) { return n === 1 ? 'Juega una vez a la Ciudad sin fin' : 'Juega a la Ciudad sin fin ' + n + '×'; } },
  { id: 'arten', sym: '🧭', ab: 8, n: [1, 2, 3], text: function (n) { return n === 1 ? 'Supera una encrucijada' : 'Logra ' + n + ' encrucijadas'; } }
];
var WOCHE_TALER = 25, WOCHE_ALLE = 30;
function wochenKey() { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function hashS(t) { var x = 2166136261; for (var i = 0; i < t.length; i++) { x ^= t.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
L.wocheAufgaben = function (D) {
  var key = wochenKey(), w = D.woche;
  if (!w || w.key !== key) {
    var moeglich = WOCHE.filter(function (a) { return (D.level || 1) >= a.ab; }), x = hashS('loch-woche-' + key), wahl = [];
    while (wahl.length < 3 && moeglich.length) { var i = x % moeglich.length; wahl.push(moeglich.splice(i, 1)[0].id); x = Math.floor(x / 7) + 13; }
    var stufe = Math.min(2, Math.floor(((D.stat && D.stat.spiele) || 0) / 25));      // wer viel spielt, bekommt etwas größere Aufgaben
    w = D.woche = { key: key, wahl: wahl, stufe: stufe, z: {}, ab: {}, alle: false };
  }
  return w.wahl.map(function (id) {
    var a = WOCHE.filter(function (q) { return q.id === id; })[0], n = a.n[w.stufe], ist = w.z[id] || 0;
    return { id: id, sym: a.sym, text: a.text(n), n: n, ist: Math.min(ist, n), fertig: ist >= n, abgeholt: !!w.ab[id] };
  });
};
function wocheAbholbar(D) {
  if (!D.woche) return false;
  var liste = L.wocheAufgaben(D);
  return liste.some(function (a) { return a.fertig && !a.abgeholt; }) || (liste.every(function (a) { return a.abgeholt; }) && !D.woche.alle);
}
/* nach jeder Runde mitzählen; gibt die gerade geschafften Aufgaben zurück (für den Ende-Bildschirm) */
L.wocheZaehlen = function (D, erg) {
  var vorher = L.wocheAufgaben(D), z = D.woche.z, cfg = erg.cfg || {};
  function plus(id, n) { if (n > 0) z[id] = (z[id] || 0) + n; }
  plus('sachen', erg.gefressen || 0);
  if (erg.modus === 'abenteuer' && erg.sterne >= 1) plus('level', 1);
  if (erg.modus === 'abenteuer' || erg.modus === 'schatz') plus('sterne', erg.sterne || 0);
  plus('riesen', (erg.boss ? 1 : 0) + ((erg.ring && erg.ring.riesen) || 0));
  if (erg.modus === 'duell' && erg.platz === 1) plus('duell', 1);
  plus('durch', (erg.ring && erg.ring.ringe) || 0);
  if (erg.modus === 'endlos') plus('stadt', 1);
  if (cfg.spielart && erg.sterne >= 1) plus('arten', 1);
  var nachher = L.wocheAufgaben(D);
  return nachher.filter(function (a, i) { return a.fertig && !vorher[i].fertig; });
};

L.zieleKarten = function (S, P, neuZeichnen) {
  var D = S.daten; D.ziele = D.ziele || {};
  /* 📅 Woche */
  var woche = L.wocheAufgaben(D), alleAb = woche.every(function (a) { return a.abgeholt; });
  var wKarte = h('div', { class: 'ln-karte ln-ziel-karte ln-woche-karte' },
    h('h3', null, '📅 Misiones semanales', h('span', { class: 'ln-album-stand', text: 'nuevas cada lunes' })),
    woche.map(function (a) {
      var knopf = a.fertig && !a.abgeholt ? L.knopf('🎁', '+' + L.kurz(tl(D, WOCHE_TALER)) + ' 🪙', function () {
        var t = tl(D, WOCHE_TALER); D.woche.ab[a.id] = 1; D.taler += t; S.speichere(); L.Klang.muenze(); L.Klang.trara(false);
        S.toast('🎉 ¡Misión semanal lograda: +' + L.kurz(t) + ' monedas!'); neuZeichnen();
      }, 'ln-gruen ln-klein') : h('span', { class: 'ln-ziel-ok', text: a.abgeholt ? '✓' : a.ist + ' / ' + (a.n >= 1000 ? L.zahl(a.n) : a.n) });
      return h('div', { class: 'ln-ziel' + (a.abgeholt ? ' ln-erledigt' : '') }, h('span', { class: 'ln-ziel-sym', text: a.sym }),
        h('div', { class: 'ln-wachs' }, h('b', { text: a.text }), h('i', { class: 'ln-a-balken' }, h('i', { style: { width: Math.round(a.ist / a.n * 100) + '%' } }))), knopf);
    }),
    alleAb && !D.woche.alle ? L.knopf('🎁', '¡Las 3 logradas! +' + L.kurz(tl(D, WOCHE_ALLE)) + ' monedas extra', function () {
      var t = tl(D, WOCHE_ALLE); D.woche.alle = true; D.taler += t; S.speichere(); L.Klang.trara(true); try { L.konfetti(S.wurzel, 50); } catch (e) { /* egal */ }
      S.toast('🏆 ¡Semana completa: +' + L.kurz(t) + ' monedas!'); neuZeichnen();
    }, 'ln-haupt ln-gold ln-breit') : h('p', { class: 'ln-hinweis', text: D.woche.alle ? '🏆 ¡Todo listo esta semana, genial!' : '¿Logras las 3? Te damos ' + L.kurz(tl(D, WOCHE_ALLE)) + ' monedas extra.' }));
  /* 🏆 Große Ziele */
  var zKarte = h('div', { class: 'ln-karte ln-ziel-karte' }, h('h3', null, '🏆 Grandes metas', h('span', { class: 'ln-album-stand', text: 'cada etapa = carta especial' })),
    L.ZIELE.map(function (z) {
      var s = zielStand(D, z), fertig = s.fertig, ziel = s.naechste, anteil = fertig ? 1 : Math.min(1, s.wert / ziel);
      var karten = h('span', { class: 'ln-ziel-stufen' }, z.stufen.map(function (x, i) { return h('i', { class: i < s.ab ? 'ln-an' : '', title: zahlText(z, x), text: STUFE_SYM[i] }); }));
      var knopf = s.abholbar ? L.knopf('🎁', '+' + L.kurz(tl(D, STUFE_TALER[s.ab])) + ' 🪙', function () {
        var t = tl(D, STUFE_TALER[s.ab]); D.ziele[z.id] = s.ab + 1; D.taler += t; S.speichere(); L.Klang.abzeichen(); L.Klang.trara(true);
        try { L.konfetti(S.wurzel, 60); } catch (e) { /* egal */ }
        S.toast(STUFE_SYM[s.ab] + ' Carta especial: ' + z.name + ' – +' + L.kurz(t) + ' monedas!'); neuZeichnen();
      }, 'ln-gruen ln-klein') : h('span', { class: 'ln-ziel-ok', text: fertig ? '💎 ¡completo!' : zahlText(z, s.wert) + ' / ' + zahlText(z, ziel) });
      return h('div', { class: 'ln-ziel' + (fertig ? ' ln-erledigt' : '') }, h('span', { class: 'ln-ziel-sym', text: z.sym }),
        h('div', { class: 'ln-wachs' }, h('b', null, z.name, karten), h('small', { text: z.text }), h('i', { class: 'ln-a-balken' }, h('i', { style: { width: Math.round(anteil * 100) + '%' } }))), knopf);
    }));
  return [wKarte, zKarte];
};
})();
/* 🕳️ Loch Nimmersatt – Teil 8b: 🎉 Große Sause (nach jedem 5. Level eine Fress-Orgie, man kann nicht verlieren)
   🏙️ Turm-Schlucht: Wolkenkratzer bis über die Wolken rutschen Stockwerk für Stockwerk ins Loch – jeder Turm macht das Loch riesig.
   Die Türme sind „Skript-Dinge“: keine Physik, das Spiel senkt sie selbst ab (schont den Akku, wirkt trotzdem gewaltig). */
(function () {
'use strict';
var L = window.LochTeile, h = L.h, T = window.THREE, PI = Math.PI;
var F = L.FARBE, W = F.W, K = L.TYPEN;
function typ(key, def) { def.key = key; K[key] = def; }

/* ---------- Bausteine: ein Stockwerk ist 3 hoch, 10 breit (Größe kommt über die Skalierung) ---------- */
var TURMGLAS = [0x90caf9, 0x80cbc4, 0x9fa8da, 0xa5d6a7, 0xffcc80, 0xce93d8, 0x81d4fa, 0xb0bec5, 0xf48fb1];
typ('turm_stock', { form: 'box', farben: TURMGLAS, laut: 'glas', bau: function (B) {
  B.q(10, 3, 10, 0, 0, 0, W, { fenster: [3, 2.5], rund: 0.06 });
  B.q(10.5, 0.32, 10.5, 0, 2.84, 0, F.dunkelgrau, { rund: 0.06 });
  [[-4.85, -4.85], [4.85, -4.85], [-4.85, 4.85], [4.85, 4.85]].forEach(function (q) { B.q(0.6, 3, 0.6, q[0], 0, q[1], F.hellgrau, { rund: 0.05 }); });
} });
typ('turm_fuss', { form: 'box', farben: TURMGLAS, laut: 'glas', bau: function (B) {
  B.q(10, 3, 10, 0, 0, 0, W, { fenster: [3, 2.5], rund: 0.06 });
  B.q(10.3, 1.5, 10.3, 0, 0, 0, 0x263238, { rund: 0.06 });
  B.q(3.2, 1.3, 0.3, 0, 0, 5.1, F.glas); B.q(4.2, 0.25, 1.6, 0, 1.5, 5.6, F.hellgrau);
  B.q(10.5, 0.32, 10.5, 0, 2.84, 0, F.dunkelgrau, { rund: 0.06 });
} });
typ('turm_dach', { form: 'box', laut: 'metall', bau: function (B) {
  B.q(10.5, 0.5, 10.5, 0, 0, 0, F.dunkelgrau);
  B.q(6.5, 2.4, 6.5, 0, 0.5, 0, F.hellgrau); B.q(2.6, 1.2, 2.6, 2.4, 2.9, -2.2, F.dunkelgrau);
  B.z(0.18, 0.32, 8, 0, 2.9, 0, F.hellgrau, { seg: 5 }); B.k(0.5, 0, 11.1, 0, F.rot, { seg: 6, leucht: 1 });
} });
typ('turm_rund', { form: 'zyl', farben: TURMGLAS, laut: 'glas', bau: function (B) {
  B.z(5, 5, 3, 0, 0, 0, W, { seg: 22, fenster: [3, -2.4] });
  B.z(5.28, 5.28, 0.32, 0, 2.84, 0, F.dunkelgrau, { seg: 22 });
} });
typ('turm_rund_dach', { form: 'zyl', laut: 'metall', bau: function (B) {
  B.z(5.28, 5.28, 0.45, 0, 0, 0, F.dunkelgrau, { seg: 22 }); B.z(3.0, 4.6, 2.4, 0, 0.45, 0, F.hellgrau, { seg: 18 });
  B.z(0.2, 0.36, 9, 0, 2.85, 0, F.hellgrau, { seg: 6 }); B.k(0.55, 0, 12, 0, F.rot, { seg: 6, leucht: 1 });
} });
L.sorteNeu('turm', { sym: '🏙️', name: 'Pisos de torre', keys: 'turm_stock turm_fuss turm_dach turm_rund turm_rund_dach' });
if (L.dingNamenNeu) L.dingNamenNeu({ turm_stock: 'Piso de torre', turm_fuss: 'Entrada de torre', turm_dach: 'Techo de torre', turm_rund: 'Piso de torre redonda', turm_rund_dach: 'Aguja de torre redonda' });

/* ---------- Wie groß ist das Loch? (für Ansagen + Ende) ---------- */
var VERGLEICH = [[0, '🍒', 'una cereza'], [1.6, '🚲', 'una bici'], [3.5, '🚗', 'un auto'], [9, '🚌', 'un autobús'], [18, '🏠', 'una casa'],
  [40, '🏢', 'un rascacielos'], [90, '⚽', 'una cancha de fútbol'], [200, '🏟️', 'un estadio'], [330, '🏙️', 'un barrio entero'], [800, '🌆', 'una ciudad entera']];
L.sauseVergleich = function (durchmesser) {
  var v = VERGLEICH[0]; for (var i = 0; i < VERGLEICH.length; i++) if (durchmesser >= VERGLEICH[i][0]) v = VERGLEICH[i];
  return { sym: v[1], name: v[2] };
};

/* ======================================================================
   🏙️ Welt: Turm-Schlucht – eine große Stadt, mittendrin ein Zickzack-Weg aus immer größeren Türmen
   ====================================================================== */
var GR = [3.6, 6.7, 12.5, 23.4, 43.8, 82, 153];           // Grundbreite der Türme (jeder ≈ 1,87 × größer – ein Turm macht das Loch doppelt so breit)
L.THEMEN.sause_turm = { name: 'Cañón de Torres', symbol: '🏙️', r0: 1.6, zeit: 50, beta: 0.26, C: 0.18, sause: 'turm',
  bau: function (seed, st, stufe) {
    var WW = L.weltWerkzeug, rnd = L.zufall(seed), blk = 46, str = 14, n = 15, B = n * (blk + str), T2 = B;
    var V = new WW.Verteiler(B, T2, rnd), S = WW.stadtBoden(B, T2, blk, str, rnd, st, true), g = S.g;
    // Start auf einem kleinen Platz im Süden
    var startBlock = null, bd = 1e9;
    S.bloecke.forEach(function (b) { var d = Math.hypot(b.cx, b.cz - T2 * 0.3); if (d < bd) { bd = d; startBlock = b; } });
    var start = { x: startBlock.cx, z: startBlock.cz };
    // Start-Platz: warmes Pflaster mit Fugen
    function pflaster(x0, z0, w, d, f1, f2) {
      g.fillStyle = f1; g.fillRect(x0, z0, w, d);
      g.fillStyle = f2; for (var px = 0; px < w; px += 2) for (var pz = (px / 2) % 2; pz < d; pz += 2) g.fillRect(x0 + px + 0.08, z0 + pz + 0.08, 1.84, 1.84);
    }
    pflaster(startBlock.x0 + 1, startBlock.z0 + 1, blk - 2, blk - 2, '#c9b99c', '#d8cab0');
    // Türme im Zickzack nach Norden (oben im Bild), jeder ein Stück größer
    var tuerme = [], vorher = { x: start.x, z: start.z, b: 8 };
    GR.forEach(function (b, k) {
      var best = null;
      for (var v = 0; v < 160 && !best; v++) {
        var seite = k % 2 ? 1 : -1, a = -PI / 2 + seite * (0.45 + rnd() * 0.55) + (v > 60 ? (rnd() - 0.5) * 2.4 : 0);
        var D = (vorher.b + b) * 0.5 * (1.18 + v * 0.01) + 7, x = vorher.x + Math.cos(a) * D, z = vorher.z + Math.sin(a) * D;
        if (Math.abs(x) + b * 0.75 + 8 > B / 2 || Math.abs(z) + b * 0.75 + 8 > T2 / 2) continue;
        if (Math.hypot(x - start.x, z - start.z) < b * 0.75 + 14) continue;
        var ok = tuerme.every(function (t) { return Math.hypot(t.x - x, t.z - z) > (t.b + b) * 0.62 + 6; });
        if (ok) best = { x: x, z: z };
      }
      if (!best) return;
      var rund = k === 2 || k === 5, s = b / 10.5, farbe = TURMGLAS[Math.floor(rnd() * TURMGLAS.length)], ry = rund ? 0 : Math.floor(rnd() * 4) * PI / 2;
      var t = { x: best.x, z: best.z, b: b, k: k, rund: rund };
      tuerme.push(t); vorher = t;
      // Stockwerke: unten breit, dann zwei Rücksprünge – wie ein echter Wolkenkratzer
      var nS = 14 + 3 * k, y = 0, stufen = [[0.55, 1], [0.3, 0.8], [0.15, 0.62]];
      var nr = 0;
      stufen.forEach(function (sf, si) {
        var anz = Math.max(2, Math.round(nS * sf[0])), sk = s * sf[1];
        for (var i = 0; i < anz; i++) {
          var tk = rund ? 'turm_rund' : (si === 0 && i === 0 ? 'turm_fuss' : 'turm_stock');
          V.liste.push({ typ: tk, x: t.x, z: t.z, y: y, ry: ry, s: sk, farbe: farbe, skript: true, bleibt: true, daten: { turm: k, nr: nr++ } });
          y += 3 * sk;
        }
        if (si === 2) V.liste.push({ typ: rund ? 'turm_rund_dach' : 'turm_dach', x: t.x, z: t.z, y: y, ry: ry, s: sk, skript: true, bleibt: true, daten: { turm: k, nr: nr++, dach: true } });
      });
      t.h = y + 12 * s * 0.62;
    });
    function turmFrei(x, z, r) { return tuerme.every(function (t) { return Math.hypot(t.x - x, t.z - z) > t.b * 0.75 + r + 2; }); }
    function setz(tk, x, z, ry, sk) { if (!L.TYPEN[tk]) return false; var bb = L.geometrie(L.TYPEN[tk]).boundingBox, r = Math.hypot(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2 * sk * 0.85; if (!turmFrei(x, z, r) || !V.frei(x, z, r)) return false; V.setz(tk, x, z, ry, sk); return true; }
    // 🍬 Futter-Spuren: vom Start zum ersten Turm (zeigt den Weg und macht gleich satt), danach zu den nächsten
    function spur(von, bis, typen, abst, sk) {
      var dx = bis.x - von.x, dz = bis.z - von.z, l0 = Math.hypot(dx, dz), n = Math.max(2, Math.floor(l0 / abst));
      for (var i = 1; i < n; i++) { var f = i / n; setz(typen[i % typen.length], von.x + dx * f + (rnd() - 0.5) * abst * 0.5, von.z + dz * f + (rnd() - 0.5) * abst * 0.5, rnd() * PI * 2, sk); }
    }
    if (tuerme[0]) spur(start, tuerme[0], ['leitkegel', 'hydrant', 'muelltonne', 'briefkasten', 'blumenkuebel', 'parkuhr'], 1.5, 1);
    if (tuerme[1]) spur(tuerme[0], tuerme[1], ['bank', 'roller', 'muelltonne', 'telefonzelle', 'blumenkuebel'], 2.2, 1);
    if (tuerme[2]) spur(tuerme[1], tuerme[2], ['auto', 'kleinwagen', 'taxi', 'kiosk'], 5.5, 1);
    // Rund um den Start: viel kleines Futter (das erste Wachsen geht schnell)
    var KLEIN =['hydrant', 'muelltonne', 'briefkasten', 'parkuhr', 'bank', 'leitkegel', 'schild', 'roller', 'fahrrad', 'blumenkuebel', 'laterne', 'telefonzelle'];
    for (var i = 0; i < 520; i++) {
      var a = rnd() * PI * 2, d = 3 + Math.sqrt(rnd()) * 46, x = start.x + Math.cos(a) * d, z = start.z + Math.sin(a) * d, tk = KLEIN[Math.floor(rnd() * KLEIN.length)];
      setz(tk, x, z, rnd() * PI * 2, tk === 'fahrrad' ? 0.42 : 1);
    }
    for (i = 0; i < 40; i++) { a = rnd() * PI * 2; d = 10 + Math.sqrt(rnd()) * 50; setz(['auto', 'taxi', 'kleinwagen', 'kiosk', 'baum', 'auto'][i % 6], start.x + Math.cos(a) * d, start.z + Math.sin(a) * d, rnd() * PI * 2, 1); }
    // Stadt drumherum: nah am Weg Häuser, weiter weg große Bürotürme (am Schluss frisst man die halbe Stadt)
    var NAH = ['reihenhaus', 'laden', 'haus_rot', 'haus_grau', 'haus_braun', 'kiosk', 'reihenhaus'], FERN = ['buero', 'buero_hoch', 'hochhaus', 'buero', 'parkhaus', 'rundturm', 'buero_hoch', 'wolkenkratzer'];
    S.bloecke.forEach(function (b) {
      if (b === startBlock) return;
      var dS = Math.hypot(b.cx - start.x, b.cz - start.z), dT = Math.min.apply(null, tuerme.map(function (t) { return Math.hypot(t.x - b.cx, t.z - b.cz) - t.b * 0.5; }));
      if (dS < 200 || dT < 120) {
        [[-11, -11], [11, -11], [-11, 11], [11, 11]].forEach(function (q) { if (rnd() < 0.8) setz(NAH[Math.floor(rnd() * NAH.length)], b.cx + q[0], b.cz + q[1], Math.floor(rnd() * 4) * PI / 2, 0.9 + rnd() * 0.15); });
        for (var j = 0; j < 4; j++) setz(rnd() < 0.5 ? 'baum' : 'auto', b.x0 + 3 + rnd() * (blk - 6), b.z0 + 3 + rnd() * (blk - 6), rnd() * PI * 2, rnd() < 0.5 ? 1.2 : 1);
      } else {
        pflaster(b.x0 + 1, b.z0 + 1, blk - 2, blk - 2, '#a9a49a', '#b6b1a6');     // Büro-Viertel: Pflaster statt Rasen
        var t1 = FERN[Math.floor(rnd() * FERN.length)];
        if (t1 === 'wolkenkratzer' || t1 === 'parkhaus') setz(t1, b.cx, b.cz, Math.floor(rnd() * 4) * PI / 2, t1 === 'parkhaus' ? 1 : 0.95);
        else [[-11, -11], [11, 11]].forEach(function (q) { setz(FERN[Math.floor(rnd() * 5)], b.cx + q[0], b.cz + q[1], Math.floor(rnd() * 4) * PI / 2, 0.95 + rnd() * 0.1); });
        setz('baum', b.cx + 13, b.cz - 13, rnd() * 6, 1.3);
      }
    });
    // Autos auf den Straßen
    var FZ = ['auto', 'auto', 'taxi', 'kleinwagen', 'lieferwagen', 'bus', 'lkw'];
    for (var aN = 0; aN < 110; aN++) {
      var waag = rnd() < 0.5, idx = Math.floor(rnd() * ((waag ? S.nz : S.nx) + 1)), spur = (rnd() < 0.5 ? -1 : 1) * str * 0.22, pos = (rnd() - 0.5) * B * 0.95;
      setz(FZ[Math.floor(rnd() * FZ.length)], waag ? pos : S.ox + idx * S.schritt + spur, waag ? S.oz + idx * S.schritt + spur : pos, waag ? (spur > 0 ? 0 : PI) : (spur > 0 ? -PI / 2 : PI / 2), 1);
    }
    var lb = WW.laubFarbe(st, rnd); if (lb != null) V.liste.forEach(function (o) { if (o.typ === 'baum') o.farbe = WW.laubFarbe(st, rnd); });
    return { groesse: [B, T2], boden: S.lw.c, objekte: V.liste, umland: 0x6b7077, glas: 0x8ec5f0, start: start, tuerme: tuerme, wetter: null };
  } };

/* ======================================================================
   🎳 Welt: Domino-Allee – eine Festallee, darauf eine Reihe aus immer größeren Dingen (jedes genau eine Nummer größer)
   ====================================================================== */
var DOMINO = [['apfel', 0.75], ['cupcake', 1.0], ['keks', 1.33], ['kuerbis', 1.77], ['ball', 2.35], ['ufo', 3.13], ['sandburg', 4.16], ['brunnen', 5.53],
  ['riesenrad', 7.36], ['lebkuchenhaus', 9.79], ['spielburg', 13], ['riesentorte', 17.3], ['riesenbaum', 23], ['wolkenkratzer', 30.6], ['fernsehturm', 40.7], ['stadion', 54.2]];
var SEITE = ['blume', 'pilz', 'erdbeere', 'muffin', 'cupcake', 'donut', 'kuerbis', 'blumenkuebel', 'bank', 'baum', 'obstbaum', 'busch', 'popcornwagen', 'rummelbude',
  'losbude', 'zuckerbude', 'kiosk', 'karussell', 'kettenkarussell', 'haus_rot', 'haus_braun', 'reihenhaus', 'schirm', 'marktstand', 'gluecksradstand', 'fass',
  'kuchen', 'makrone', 'liebesapfel', 'eiswagen', 'brunnen', 'spielhaus', 'heuballen', 'tanne', 'zuckerwatte', 'lebkuchenhaus', 'buero', 'laden'];
/* wie breit ist ein Ding „von Natur aus“ (so rechnet auch der Motor: passt/ganz zählen mit) */
function natBreite(k) {
  var t = L.TYPEN[k]; if (!t) return 0;
  var bb = L.geometrie(t).boundingBox, w = bb.max.x - bb.min.x, d = bb.max.z - bb.min.z, mb = Math.min(w, d), gr = Math.max(w, d);
  return t.ganz ? gr : t.passt ? Math.max(mb, gr * t.passt) : mb;
}
L.THEMEN.sause_domino = { name: 'Avenida Dominó', symbol: '🎳', r0: 0.5, zeit: 55, beta: 0.26, C: 0.18, sause: 'domino',
  bau: function (seed, st, stufe) {
    var WW = L.weltWerkzeug, rnd = L.zufall(seed), B = 420, T2 = 600;
    var V = new WW.Verteiler(B, T2, rnd), lw = WW.leinwand(B, T2, 4096), g = lw.g, gf = WW.grasFarben(st);
    g.fillStyle = gf.grund; g.fillRect(-B / 2, -T2 / 2, B, T2);
    WW.flecken(g, rnd, B, T2, 900, gf.fl, 2, 9, 0.3);
    var start = { x: 0, z: T2 / 2 - 22 };
    // die Reihe: Positionen + Größen
    var kette = [], z = start.z - 3.2, nat;
    DOMINO.forEach(function (e, k) {
      nat = natBreite(e[0]); if (!nat) return;
      var m = e[1], vor = kette[kette.length - 1];
      if (vor) z -= (vor.m + m) / 2 + 1.2 + 0.45 * m;
      kette.push({ typ: e[0], m: m, s: m / nat, x: Math.sin(kette.length * 0.8) * Math.min(28, 1.5 + m * 0.35), z: z, k: kette.length });
    });
    function breiteBei(i) { return Math.max(5, kette[i].m * 1.5 + 3); }
    // 🟥 die Allee: Pflasterband mit rotem Teppich, wird mit den Dingen immer breiter
    function band(farbe, faktor, extra) {
      g.fillStyle = farbe; g.beginPath();
      var links = [], rechts = [];
      kette.forEach(function (p, i) { var w = breiteBei(i) * faktor / 2 + (extra || 0); links.push([p.x - w, p.z]); rechts.push([p.x + w, p.z]); });
      var w0 = breiteBei(0) * faktor / 2 + (extra || 0), wl = breiteBei(kette.length - 1) * faktor / 2 + (extra || 0), last = kette[kette.length - 1];
      g.moveTo(start.x - w0, start.z + 12); links.forEach(function (p) { g.lineTo(p[0], p[1]); }); g.lineTo(last.x - wl, last.z - last.m * 0.8);
      g.lineTo(last.x + wl, last.z - last.m * 0.8); for (var i = rechts.length - 1; i >= 0; i--) g.lineTo(rechts[i][0], rechts[i][1]); g.lineTo(start.x + w0, start.z + 12);
      g.closePath(); g.fill();
    }
    band('#c9a27a', 1, 1.2); band('#e3c39b', 1, 0); band('#c8323c', 0.42, 0); band('#e2525a', 0.3, 0);
    // Teller mit Nummer unter jedem Ding der Reihe
    kette.forEach(function (p, i) {
      var rT = p.m * 0.68 + 0.4;
      g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.arc(p.x, p.z, rT, 0, PI * 2); g.fill();
      g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(p.x, p.z, rT * 0.86, 0, PI * 2); g.fill();
      var fs = Math.max(0.85, p.m * 0.32);
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(p.x, p.z + rT + fs * 0.75, fs * 0.85, 0, PI * 2); g.fill();
      g.fillStyle = '#c8323c'; g.font = 'bold ' + fs + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), p.x, p.z + rT + fs * 0.8);
    });
    // die Reihe selbst (echte Dinge mit Physik – sie kullern ins Loch)
    kette.forEach(function (p) { V.setz(p.typ, p.x, p.z, p.k === 0 ? 0 : (rnd() - 0.5) * 0.6, p.s, { daten: { domino: p.k } }); });
    function setz(tk, x, z, ry, sk) { if (!L.TYPEN[tk]) return false; var bb = L.geometrie(L.TYPEN[tk]).boundingBox, r = Math.hypot(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2 * sk * 0.85; if (!V.frei(x, z, r)) return false; V.setz(tk, x, z, ry, sk); return true; }
    var natS = {}; SEITE.forEach(function (k) { natS[k] = natBreite(k); });
    function seitenDing(t) {          // ein Ding, das von Natur aus ungefähr t breit ist
      var best = null, bw = 1e9;
      for (var i = 0; i < 6; i++) { var k = SEITE[Math.floor(rnd() * SEITE.length)]; if (!natS[k]) continue; var w = Math.abs(Math.log(natS[k] / t)); if (w < bw) { bw = w; best = k; } }
      return best ? { typ: best, s: Math.max(0.6, Math.min(1.6, t / natS[best])) } : null;
    }
    // 🏮 Laternen links und rechts der Allee – sie wachsen mit
    kette.forEach(function (p, i) {
      var w = breiteBei(i) / 2 + 1.4, sl = Math.max(1, p.m / 4.5);
      [-1, 1].forEach(function (sg) { setz('laterne', p.x + sg * w, p.z, 0, sl); });
      if (i < kette.length - 1) { var q = kette[i + 1], wq = (breiteBei(i) + breiteBei(i + 1)) / 4 + 1.4; [-1, 1].forEach(function (sg) { setz('laterne', (p.x + q.x) / 2 + sg * wq, (p.z + q.z) / 2, 0, (sl + Math.max(1, q.m / 4.5)) / 2); }); }
    });
    // 🍬 Naschzeug neben der Allee: immer so groß, dass man es gerade nebenbei futtern kann
    kette.forEach(function (p, i) {
      var vor = kette[i - 1], nach = kette[i + 1];
      var z0 = nach ? (p.z + nach.z) / 2 : p.z - p.m, z1 = vor ? (p.z + vor.z) / 2 : start.z + 14, wA = breiteBei(i) / 2 + 2, weit = Math.min(B / 2 - 4, wA + 8 + p.m * 5);
      var n = Math.round(22 + Math.min(40, (z1 - z0) * (weit - wA) / Math.max(3, p.m * p.m * 1.6)));
      for (var j = 0; j < n; j++) {
        var sg = rnd() < 0.5 ? -1 : 1, ab = wA + Math.pow(rnd(), 1.6) * (weit - wA), zz = z0 + rnd() * (z1 - z0);
        var sd = seitenDing(p.m * (0.18 + rnd() * 0.42)); if (!sd) continue;
        setz(sd.typ, p.x + sg * ab, zz, rnd() * PI * 2, sd.s);
      }
    });
    // ganz am Anfang: ein paar Beeren & Blumen zum Warmwerden
    for (var b = 0; b < 40; b++) { var a = rnd() * PI * 2, d = 1.5 + rnd() * 9; setz(['beere', 'erdbeere', 'blume', 'kirsche', 'pilz'][b % 5], start.x + Math.cos(a) * d, start.z + Math.sin(a) * d, rnd() * PI * 2, 0.9 + rnd() * 0.3); }
    // 🎡 hinter dem Stadion: der Festplatz – Futter für das Riesenloch am Schluss
    var ende = kette[kette.length - 1], fz0 = ende.z - ende.m * 0.8 - 6;
    for (var f = 0; f < 200; f++) {
      var fx = (rnd() - 0.5) * (B - 20), fz = -T2 / 2 + 10 + rnd() * (fz0 - (-T2 / 2 + 10)), sd2 = seitenDing(7 + rnd() * 20);
      if (sd2) setz(sd2.typ, fx, fz, rnd() * PI * 2, sd2.s);
    }
    // und überall sonst: je weiter weg von der Allee, desto größer (nie leere Wiese)
    function naheKette(x, zz) { var bi = 0, bd = 1e9; kette.forEach(function (p, i) { var d = Math.hypot(p.x - x, p.z - zz); if (d < bd) { bd = d; bi = i; } }); return { i: bi, d: bd }; }
    for (var e2 = 0; e2 < 1400; e2++) {
      var ex = (rnd() - 0.5) * (B - 8), ez = (rnd() - 0.5) * (T2 - 8), nk = naheKette(ex, ez), pk = kette[nk.i];
      if (nk.d < breiteBei(nk.i) / 2 + 3) continue;
      var tg = Math.min(22, (Math.max(0.5, pk.m * 0.45) + Math.max(0, nk.d - breiteBei(nk.i) / 2 - 8) * 0.1) * (0.6 + rnd() * 0.8));
      var sd3 = seitenDing(tg); if (sd3) setz(sd3.typ, ex, ez, rnd() * PI * 2, sd3.s);
    }
    var lb = WW.laubFarbe(st, rnd); if (lb != null) V.liste.forEach(function (o) { if (o.typ === 'baum' || o.typ === 'obstbaum') o.farbe = WW.laubFarbe(st, rnd); });
    return { groesse: [B, T2], boden: lw.c, objekte: V.liste, umland: gf.umland, start: start, kette: kette, wetter: null };
  } };

/* ======================================================================
   🏔️ Welt: Rutsch-Berg – das Loch wohnt im Tal, dahinter ein echter Berg.
   Lawine um Lawine rutscht herunter, jede eine Nummer größer – ganz zum Schluss der Riesen-Felsbrocken.
   ====================================================================== */
var BB = 300, BT = 360, BZE = -BT / 2;                     // Tal: 300 × 360 m, der Berg beginnt am Nordrand (z = BZE)
var LAWINEN = [
  { m: 0.5, n: 46, u: [3, 15], typen: ['beere', 'erdbeere', 'kirsche', 'blume', 'apfel', 'pilz'] },
  { m: 1.0, n: 36, u: [17, 34], typen: ['apfel', 'birne', 'kohl', 'milchkanne', 'holzkiste', 'mondstein', 'kartoffelsack', 'schneehaufen'] },
  { m: 1.9, n: 28, u: [37, 62], typen: ['kuerbis', 'melone', 'fass', 'heuballen', 'stein', 'korb', 'busch', 'schneemann'] },
  { m: 3.5, n: 22, u: [66, 100], typen: ['stein', 'traktor', 'tanne', 'baum', 'obstbaum', 'anhaenger', 'holzwagen', 'ziehbrunnen', 'auto'] },
  { m: 7, n: 15, u: [106, 155], typen: ['haus_rot', 'haus_braun', 'maehdrescher', 'huehnerstall', 'silo', 'wasserturm', 'stein'] },
  { m: 13, n: 10, u: [165, 235], typen: ['bauernhaus', 'scheune', 'kirche', 'gartenhaus', 'riesenkuerbis', 'riesenmelone', 'schule'] },
  { m: 30, n: 1, u: [272, 272], typen: ['stein'], brocken: true }
];
function bergH(x, z) {                                     // Höhe der Berge rund ums Tal (im Tal selbst 0)
  var u = BZE - z, ux = Math.abs(x) - BB / 2, us = z - BT / 2, h = 0;
  if (u > 0) h = 215 * (1 - Math.exp(-u / 390));           // Nordhang: unten ~29° steil, oben flacher
  if (ux > 0) h = Math.max(h, 150 * (1 - Math.exp(-ux / 190)) * (1 + 0.22 * Math.sin(z * 0.011 + 1.3)));
  if (us > 0) h = Math.max(h, 60 * (1 - Math.exp(-us / 150)));
  if (h <= 0) return 0;
  return h * (1 + Math.sin(x * 0.021 + 0.7) * Math.cos(z * 0.017) * 0.08 + Math.sin(x * 0.053 - z * 0.041) * 0.04);
}
function bergNeigung(x, z) { return (bergH(x, z - 0.5) - bergH(x, z + 0.5)); }   // Anstieg je Meter nach Norden
L.THEMEN.sause_berg = { name: 'Monte Avalancha', symbol: '🏔️', r0: 0.5, zeit: 60, beta: 0.26, C: 0.18, sause: 'berg',
  bau: function (seed, st, stufe) {
    var WW = L.weltWerkzeug, rnd = L.zufall(seed), B = BB, T2 = BT;
    var V = new WW.Verteiler(B, T2, rnd), lw = WW.leinwand(B, T2, 2048), g = lw.g, gf = WW.grasFarben(st);
    g.fillStyle = gf.grund; g.fillRect(-B / 2, -T2 / 2, B, T2);
    WW.flecken(g, rnd, B, T2, 700, gf.fl, 2, 10, 0.3);
    // ein Bach schlängelt sich durchs Tal, ein Feldweg vom Berg herunter
    g.lineCap = 'round'; g.lineJoin = 'round';
    function linie(pkte, farbe, breite) { g.strokeStyle = farbe; g.lineWidth = breite; g.beginPath(); pkte.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.stroke(); }
    var bach = [], weg = [];
    for (var bz = -T2 / 2; bz <= T2 / 2; bz += 10) bach.push([B * 0.3 + Math.sin(bz * 0.03) * 22, bz]);
    for (var wz = -T2 / 2; wz <= T2 / 2; wz += 10) weg.push([Math.sin(wz * 0.02 + 1) * 14 - 20, wz]);
    linie(weg, '#c8a978', 7); linie(weg, '#d9bd8c', 5);
    linie(bach, '#5aa6d6', 9); linie(bach, '#7cc3ec', 6); linie(bach, 'rgba(255,255,255,.35)', 1.2);
    // Lawinen-Vorrat am Hang (Skript-Dinge: das Spiel lässt sie später herunterrutschen)
    var platz = [];
    LAWINEN.forEach(function (w, k) {
      var xw = Math.min(B / 2 - 12, 30 + w.m * 9);
      for (var i = 0, n = 0; i < w.n * 30 && n < w.n; i++) {
        var tk = w.typen[Math.floor(rnd() * w.typen.length)], nat = natBreite(tk); if (!nat) continue;
        var m = w.brocken ? w.m : w.m * (0.75 + rnd() * 0.5), sk = Math.max(0.5, Math.min(w.brocken ? 99 : 2.2, m / nat));
        var bb = L.geometrie(L.TYPEN[tk]).boundingBox, rr = Math.hypot(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2 * sk;
        var x = w.brocken ? 0 : (rnd() * 2 - 1) * xw, u = w.u[0] + rnd() * (w.u[1] - w.u[0]);
        if (platz.some(function (p) { return Math.hypot(p.x - x, p.u - u) < (p.r + rr) * 0.8; })) continue;
        platz.push({ x: x, u: u, r: rr }); n++;
        var z = BZE - u;
        V.liste.push({ typ: tk, x: x, z: z, y: bergH(x, z), ry: rnd() * PI * 2, s: sk, skript: true, bleibt: true, daten: { lawine: k, u: u, brocken: !!w.brocken } });
      }
    });
    function setz(tk, x, z, ry, sk) { if (!L.TYPEN[tk]) return false; var bb = L.geometrie(L.TYPEN[tk]).boundingBox, r = Math.hypot(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2 * sk * 0.85; if (!V.frei(x, z, r)) return false; V.setz(tk, x, z, ry, sk); return true; }
    var start = { x: 0, z: BZE + 40 };
    // im Tal: vorne kleines Futter, weiter hinten ein Bauernhof, am Bach Büsche, überall Blumen
    for (var a = 0; a < 90; a++) { var wi = rnd() * PI * 2, d = 1.5 + rnd() * 18; setz(['beere', 'erdbeere', 'blume', 'kirsche', 'pilz'][a % 5], start.x + Math.cos(wi) * d, start.z + Math.sin(wi) * d * 0.8, rnd() * PI * 2, 0.9 + rnd() * 0.3); }
    var TAL = ['blume', 'pilz', 'busch', 'heuballen', 'fass', 'milchkanne', 'kohl', 'kuerbis', 'baum', 'obstbaum', 'tanne', 'zaun', 'bank', 'schubkarre', 'holzkiste',
      'traktor', 'anhaenger', 'huehnerstall', 'bauernhaus', 'scheune', 'haus_rot', 'haus_braun', 'heukiste', 'ziehbrunnen'];
    var natT = {}; TAL.forEach(function (k) { natT[k] = natBreite(k); });
    for (var e = 0; e < 1100; e++) {
      var ex = (rnd() - 0.5) * (B - 8), ez = (rnd() - 0.5) * (T2 - 8), ds = Math.hypot(ex - start.x, ez - start.z);
      if (ds < 10) continue;
      var t = Math.min(14, (0.4 + ds * 0.035) * (0.5 + rnd() * 1.0)), best = null, bw = 1e9;
      for (var i2 = 0; i2 < 6; i2++) { var k2 = TAL[Math.floor(rnd() * TAL.length)]; if (!natT[k2]) continue; var wv = Math.abs(Math.log(natT[k2] / t)); if (wv < bw) { bw = wv; best = k2; } }
      if (best) setz(best, ex, ez, rnd() * PI * 2, Math.max(0.6, Math.min(1.5, t / natT[best])));
    }
    var lb = WW.laubFarbe(st, rnd); if (lb != null) V.liste.forEach(function (o) { if (o.typ === 'baum' || o.typ === 'obstbaum') o.farbe = WW.laubFarbe(st, rnd); });
    var winter = st === 'winter';
    return { groesse: [B, T2], boden: lw.c, objekte: V.liste, umland: gf.umland, start: start, wetter: null,
      kulisse: function (T3) { return bergKulisse(T3, seed, winter, gf.grund); } };
  } };

/* 🏔️ der Berg selbst: ein großes Netz aus Dreiecken (Wiese → Wald → Fels → Schnee), dazu Tannen und Felsbrocken als Schmuck */
function bergKulisse(T3, seed, winter, umland) {
  var rnd = L.zufall(seed + 77), gruppe = new T3.Group(), S = 15;
  var xs = [], zs = [], x, z;
  for (x = -BB / 2 - 900; x <= BB / 2 + 900 + 0.1; x += S) xs.push(x);
  for (z = BZE - 900; z <= BT / 2 + 600 + 0.1; z += S) zs.push(z);
  var nx = xs.length, nz = zs.length, H = new Float32Array(nx * nz), i, j;
  for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) H[j * nx + i] = bergH(xs[i], zs[j]);
  var innen = function (xx, zz) { return Math.abs(xx) <= BB / 2 + 0.01 && Math.abs(zz) <= BT / 2 + 0.01; };
  var c = new T3.Color(), cU = new T3.Color(umland), cW = new T3.Color(winter ? 0xe4edf6 : 0x74b84a), cW2 = new T3.Color(winter ? 0xd2dee9 : 0x5a9a3a);
  var cF = new T3.Color(0x9a948a), cF2 = new T3.Color(0x7d776e), cS = new T3.Color(0xf6f9ff), cS2 = new T3.Color(0xe2ecf8);
  var schnee = winter ? 18 : 118;
  // Farbe je Eckpunkt (weich verlaufend): Wiese unten, Wald-Grün, Fels, Schnee; auf der Rutschbahn gemähte Streifen
  var pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3);
  for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) {
    var k = j * nx + i, hm = H[k], mx = xs[i], mz = zs[j], u = BZE - mz;
    var steil = (Math.abs(H[k + (i < nx - 1 ? 1 : -1)] - hm) + Math.abs(H[k + (j < nz - 1 ? nx : -nx)] - hm)) / S;
    var bahn = u > 0 && u < 300 && Math.abs(mx) < BB / 2 - 4, sn = schnee + Math.sin(mx * 0.05) * 8 + Math.cos(mz * 0.043) * 6;
    if (hm < 3) c.copy(cU).lerp(cW, hm / 3 * 0.5);
    else if (bahn && hm < sn) { c.copy(cU).lerp(cW, 0.25); if (Math.floor(u / 22) % 2) c.multiplyScalar(0.94); }
    else if (hm < sn * 0.72) c.copy(cW).lerp(cW2, Math.min(1, steil * 1.1));
    else if (hm < sn) c.copy(cF).lerp(cF2, Math.min(1, steil));
    else c.copy(cS).lerp(cS2, Math.min(1, steil * 0.7));
    c.multiplyScalar(1 + (rnd() - 0.5) * 0.05);
    pos[k * 3] = mx; pos[k * 3 + 1] = hm; pos[k * 3 + 2] = mz;
    col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
  }
  var idx = [];
  for (j = 0; j < nz - 1; j++) for (i = 0; i < nx - 1; i++) {
    var a = j * nx + i, b = a + 1, d = a + nx, e = d + 1;
    if (innen(xs[i], zs[j]) && innen(xs[i + 1], zs[j + 1])) continue;     // im Tal liegt der echte Boden
    idx.push(a, d, b, b, d, e);
  }
  var geo = new T3.BufferGeometry();
  geo.setAttribute('position', new T3.BufferAttribute(pos, 3));
  geo.setAttribute('color', new T3.BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  var berg = new T3.Mesh(geo, new T3.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
  berg.receiveShadow = true; berg.position.y = -0.03; gruppe.add(berg);
  // 🌲 Wald an den Hängen (nicht da, wo die Lawinen herunterrutschen)
  var tGeo = new T3.ConeGeometry(1, 2.8, 7); tGeo.translate(0, 1.4, 0);
  var stGeo = new T3.CylinderGeometry(0.18, 0.22, 0.8, 6); stGeo.translate(0, 0.0, 0);
  var nT = 900, wald = new T3.InstancedMesh(tGeo, new T3.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), nT), m4 = new T3.Matrix4(), p = new T3.Vector3(), sc = new T3.Vector3(), qq = new T3.Quaternion();
  var nt = 0, versuch = 0;
  while (nt < nT && versuch++ < nT * 8) {
    x = (rnd() - 0.5) * (BB + 1500); z = BZE - 820 + rnd() * (BT + 1300);
    if (innen(x, z)) continue;
    var hh = bergH(x, z);
    if (hh < 1.5 || hh > schnee * (winter ? 2.4 : 0.85)) continue;
    if (z < BZE && Math.abs(x) < BB / 2 - 2 && BZE - z < 300) continue;    // Lawinen-Bahn frei lassen
    var gr = 2.6 + rnd() * 4.5;
    p.set(x, hh - 0.6, z); sc.set(gr, gr * (0.9 + rnd() * 0.4), gr); qq.setFromAxisAngle(_yAchseB, rnd() * PI);
    m4.compose(p, qq, sc); wald.setMatrixAt(nt, m4);
    c.set(winter ? (rnd() < 0.5 ? 0x2f6b4a : 0x3b7a55) : (rnd() < 0.5 ? 0x2e7d32 : 0x1f6a2a)).multiplyScalar(0.9 + rnd() * 0.2); wald.setColorAt(nt, c);
    nt++;
  }
  wald.count = nt; wald.castShadow = false; wald.receiveShadow = true; gruppe.add(wald);
  // 🪨 Felsbrocken am Hang
  var fGeo = new T3.DodecahedronGeometry(1, 0), nF = 140, fels = new T3.InstancedMesh(fGeo, new T3.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1 }), nF), nf = 0;
  versuch = 0;
  while (nf < nF && versuch++ < nF * 10) {
    x = (rnd() - 0.5) * (BB + 1400); z = BZE - 800 + rnd() * (BT + 1200);
    if (innen(x, z)) continue;
    var hf = bergH(x, z); if (hf < 6) continue;
    if (z < BZE && Math.abs(x) < BB / 2 - 2 && BZE - z < 300) continue;
    var gf2 = 3 + rnd() * 9;
    p.set(x, hf + gf2 * 0.2, z); sc.set(gf2, gf2 * (0.55 + rnd() * 0.3), gf2 * (0.8 + rnd() * 0.4)); qq.setFromEuler(new T3.Euler(rnd(), rnd() * 6, rnd()));
    m4.compose(p, qq, sc); fels.setMatrixAt(nf, m4); fels.setColorAt(nf, c.set(0x8d877e).multiplyScalar(0.8 + rnd() * 0.3)); nf++;
  }
  fels.count = nf; gruppe.add(fels);
  void stGeo; stGeo.dispose();
  return gruppe;
}
var _yAchseB = new T.Vector3(0, 1, 0);

/* ======================================================================
   Die Regeln während der Runde – L.SauseLogik(api) wird von L.Runde gerufen
   ====================================================================== */
L.SauseLogik = function (api) {
  var M = api.M, cfg = api.cfg, welt = api.welt, du = api.du, Kl = api.K, Wz = api.W;
  var art = L.THEMEN[cfg.thema] && L.THEMEN[cfg.thema].sause;
  if (art === 'turm') return turmLogik(api, M, cfg, welt, du, Kl, Wz);
  if (art === 'domino') return dominoLogik(api, M, cfg, welt, du, Kl, Wz);
  if (art === 'berg') return bergLogik(api, M, cfg, welt, du, Kl, Wz);
  return { schritt: function () {}, gefressen: function () { return false; }, kamera: function () { return false; }, info: function () { return ''; },
    neben: function () {}, ergebnis: function () { return { art: art || '?', geschafft: 0, von: 0, d: du.loch.rSicht * 2 }; }, weg: function () {} };
};

var _eu = new T.Euler(), _q = new T.Quaternion();

/* 🎳 Domino-Allee: jedes Ding der Reihe macht das Loch genau so groß, dass das nächste hineinpasst; was passt, hüpft kurz */
function dominoLogik(api, M, cfg, welt, du, Kl, Wz) {
  var C = cfg.C || 0.18, vorschau = api.vorschau, kette = [];
  M.objekte.forEach(function (o) { if (o.daten && o.daten.domino != null) kette[o.daten.domino] = o; });
  kette = kette.filter(Boolean);
  // mit Physik fällt etwas nur mit Luft ins Loch: Rundes braucht wenig, Eckiges fast die Diagonale (√2)
  function luft(o) { return o.typ.form === 'box' ? 1.48 : 1.2; }
  var r0 = du.loch.rSicht;
  kette.forEach(function (o, i) {
    var n = kette[i + 1], rJetzt = Math.max(r0, o.minBreite / 2 * luft(o));
    var rNach = n ? n.minBreite / 2 * luft(n) : rJetzt * 1.2;
    o.flaeche = Math.max(o.flaeche, (rNach * rNach - rJetzt * rJetzt) / C);
    o.zusatz = true;                          // zählt nicht zur „% der Welt“
  });
  M.gesamtFlaeche = M.objekte.reduce(function (a, o) { return a + (o.zustand === 4 || o.extra || o.zusatz ? 0 : o.flaeche); }, 0);
  var gegessen = 0, hopp = null, gehopst = {};
  var pfeilT = h('div', { class: 'ln-pfeil ln-pfeil-mini' }, h('i'), h('b', { text: '🎳' }));
  var tagT = h('div', { class: 'ln-name ln-turm-tag', text: '🎳', style: { display: 'none' } });
  if (!vorschau) { api.ui.appendChild(pfeilT); api.ui.appendChild(tagT); }
  function naechstes() { for (var i = 0; i < kette.length; i++) if (kette[i].zustand !== 4) return kette[i]; return null; }
  function passt(o) { return 2 * du.loch.rSicht >= o.minBreite * luft(o) * 0.95; }
  var nahT = 0, zielPause = 0;
  function schritt(dt) {
    var o = naechstes();
    // Autopilot hängt an einem Ding fest? Dann kurz anderes futtern (nur für Probe + Hintergrund wichtig)
    zielPause = Math.max(0, zielPause - dt);
    if (o && Math.hypot(o.x - du.loch.x, o.z - du.loch.z) < du.loch.rSicht + o.rad) { nahT += dt; if (nahT > 3.5) { nahT = 0; zielPause = 4; } } else nahT = 0;
    // 👉 Schubs: ein Ding der Reihe hat sich schräg im Loch verkeilt (passt ja nur knapp) → rutscht ohne Physik weiter hinein
    //    (auch wenn es auf etwas anderem liegt: Loch genau drunter + passt → es fällt)
    kette.forEach(function (k) {
      if ((k.zustand !== 0 && k.zustand !== 1) || !passt(k)) { k._steckT = 0; return; }
      var l = du.loch, mitte = Math.hypot(k.x - l.x, k.z - l.z) < Math.max(0.3, l.rSicht - k.minBreite * 0.42);
      if (mitte) k._steckT = (k._steckT || 0) + dt; else k._steckT = 0;
      if (k._steckT > 0.3) {
        if (k.zustand === 1) M._koerperWeg(k); else M._indexRaus(k);
        k.zustand = 3; k.loch = l.k; k.fvy = -2; k.fdreh = (Math.random() - 0.5) * 1.5; M.aktiv.push(k); k._steckT = 0;
      }
    });
    // ✨ das nächste Ding passt jetzt → es hüpft zweimal vor Freude („ich bin dran!“)
    if (o && !gehopst[o.id] && passt(o) && o.zustand === 0 && !cfg.sim) { gehopst[o.id] = true; hopp = { o: o, t: 0, y0: o.y }; Kl.boing(); }
    if (hopp) {
      var ho = hopp.o; hopp.t += dt;
      if (ho.zustand !== 0 || hopp.t > 0.9) { if (ho.zustand === 0) { ho.y = hopp.y0; M._zeichne(ho); } hopp = null; }
      else { ho.y = hopp.y0 + Math.abs(Math.sin(hopp.t * PI / 0.45)) * Math.max(0.15, ho.h * 0.22) * (1 - hopp.t / 0.9 * 0.5); M._zeichne(ho); }
    }
  }
  return {
    schritt: schritt,
    kamera: function () { return false; },
    gefressen: function (o) {
      if (!o.daten || o.daten.domino == null) return false;
      var nr = o.daten.domino; gegessen++;
      Kl.domino(nr); api.taler(1 + Math.floor(nr / 4));
      if (!cfg.sim) {
        if (gegessen === kette.length) {
          Kl.fanfare(); L.feuerwerk(Wz, { raketen: 8, dauer: 2.6 }); L.konfetti(Wz, 80); if (L.ballons) L.ballons(Wz, 9);
          api.meldung('🏆 ¡Toda la fila!', '¡Ahora cómete toda la feria!', '#ffd54a'); api.mehrZeit(8);
        } else if ((nr + 1) % 4 === 0) {
          L.konfetti(Wz, 30); Kl.trara(false); api.mehrZeit(3);
          api.meldung('🎳 ' + (nr + 1) + ' de ' + kette.length + '!', 'La siguiente es aún más grande …', '#7ee08a');
        }
      }
      return false;                                         // sonst ganz normal schlucken (Klang, Punkte, Sticker)
    },
    info: function () { return '🎳 ' + gegessen + '/' + kette.length; },
    ziel: function () { var o = naechstes(); return o && !zielPause && passt(o) && o.zustand !== 4 ? { x: o.x, z: o.z } : null; },
    neben: function (bw, bh, richtung) {
      var o = naechstes();
      if (!o) { pfeilT.style.display = 'none'; tagT.style.display = 'none'; return; }
      var ok = passt(o), txt = ok ? '🎳 N.º ' + (o.daten.domino + 1) + ' – ¡adentro!' : '🎳 N.º ' + (o.daten.domino + 1);
      if (tagT.textContent !== txt) tagT.textContent = txt;
      tagT.classList.toggle('ln-jetzt', ok);
      richtung({ x: o.x, z: o.z, h: o.h }, pfeilT, tagT);
    },
    ergebnis: function () { return { art: 'domino', geschafft: gegessen, von: kette.length, d: du.loch.rSicht * 2 }; },
    weg: function () { pfeilT.remove(); tagT.remove(); },
    _kette: kette
  };
}

/* 🏔️ Rutsch-Berg: Lawinen rutschen nacheinander den Hang herunter ins Tal (ohne Physik – das Spiel schiebt sie, bis sie liegen bleiben).
   Unten sind es ganz normale Dinge: passt eins ins Loch, fällt es hinein. */
var _xAchse = new T.Vector3(1, 0, 0), _qa = new T.Quaternion(), _qb = new T.Quaternion();
function bergLogik(api, M, cfg, welt, du, Kl, Wz) {
  var C = cfg.C || 0.18, vorschau = api.vorschau, rnd = api.rnd || Math.random;
  var wellen = LAWINEN.map(function (w, k) { return { k: k, m: w.m, dinge: [], los: false, t: 0, weg: 0, geschafft: false, brocken: !!w.brocken }; });
  M.objekte.forEach(function (o) {
    if (!o.daten || o.daten.lawine == null) return;
    wellen[o.daten.lawine].dinge.push(o);
    o.rs = { phase: 'wartet', u: o.daten.u, v: 0, roll: 0, rund: o.typ.form === 'kugel' || o.typ.form === 'zyl' };
    lage(o);
  });
  // Wachstum: was eine Lawine (zur Hälfte) bringt, reicht genau für die nächste
  function rNoetig(k) { return wellen[k].m * 0.72; }
  wellen.forEach(function (w, k) {
    var rA = k === 0 ? du.loch.rSicht : rNoetig(k), rB = k + 1 < wellen.length ? rNoetig(k + 1) * 1.08 : rNoetig(k) * 1.45;
    var per = Math.max(0, rB * rB - rA * rA) / C / Math.max(1, w.brocken ? 1 : 0.5 * w.dinge.length);
    w.dinge.forEach(function (o) { o.flaeche = Math.max(o.flaeche, per); });
  });
  M.gesamtFlaeche = M.objekte.reduce(function (a, o) { return a + (o.zustand === 4 || o.extra || o.zusatz ? 0 : o.flaeche); }, 0);

  // Lage eines Dings am Hang: steht auf dem Boden, kippt mit dem Hang, Rundes rollt
  function lage(o) {
    var rs = o.rs, amHang = rs.phase === 'wartet' || rs.phase === 'hang';
    if (amHang) { o.z = BZE - Math.max(0, rs.u); o.y = bergH(o.x, o.z); }
    var nei = amHang ? Math.atan(bergNeigung(o.x, o.z)) : 0;
    _qa.setFromAxisAngle(_yAchseB, o.ry); _qb.setFromAxisAngle(_xAchse, (rs.rund ? rs.roll : 0) + nei + (rs.wackel || 0));
    o.q.copy(_qb).multiply(_qa);
    M._zeichne(o);
  }
  var naechste = 0, seit = 99, laufT = 0, geschafft = 0, film = null, aktivW = null, rummsT = 0;
  var pfeilT = h('div', { class: 'ln-pfeil ln-pfeil-mini' }, h('i'), h('b', { text: '🏔️' }));
  var tagT = h('div', { class: 'ln-name ln-turm-tag ln-jetzt', text: '🏔️', style: { display: 'none' } });
  if (!vorschau) { api.ui.appendChild(pfeilT); api.ui.appendChild(tagT); }

  function welleLos(w) {
    w.los = true; w.t = 0; aktivW = w; naechste++; seit = 0;
    var dauer = w.brocken ? 6.5 : 2.4 + w.k * 0.6, lo = du.loch, cx = 0;
    w.dinge.forEach(function (o) { cx += o.x / w.dinge.length; });
    var f = 0.14 + 0.05 * w.k;
    w.dinge.forEach(function (o) {
      var rs = o.rs, tt = dauer * (w.brocken ? 1 : 0.75 + rnd() * 0.5);
      rs.phase = 'hang'; rs.warte = w.brocken ? 0.6 : rnd() * (0.6 + w.k * 0.15);
      rs.a = 2 * rs.u / (tt * tt); rs.vx = 0;
      // wie ein Trichter: die Lawine rutscht dahin, wo dein Loch gerade ist, und verteilt sich drumherum
      // (der Riesen-Brocken rollt genau aufs Loch zu und bleibt dort liegen, falls es noch zu klein ist)
      rs.ox = w.brocken ? 0 : (o.x - cx) * f; rs.oz = w.brocken ? 0 : (rnd() - 0.45) * (5 + w.m * 4.5);
      rs.stopp = w.brocken ? 2.2 : 0.9 + w.k * 0.15 + rnd() * 0.6;
    });
    void lo;
    Kl.grollen(dauer + 1, 0.35 + 0.07 * w.k); Kl.vibriere([30, 40, 60]);
    M.ruetteln = Math.max(M.ruetteln || 0, 0.05 + w.m * 0.02);
    if (!cfg.sim) {
      if (w.brocken) api.meldung('🪨 ¡Viene la Roca Gigante!', 'Desde lo alto de la cima: ¡prepárate!', '#ffd54a');
      else api.meldung('🏔️ ¡Avalancha ' + (w.k + 1) + ' en camino!', w.k === 0 ? '¡Atrapa todo lo que baje rodando!' : 'Esta vez, cosas aún más grandes …', '#7ee08a');
      if (w.brocken && !vorschau) { var o = w.dinge[0]; if (o) film = { o: o, zeit: 0 }; }
    }
  }
  function schrittDing(o, dt) {
    var rs = o.rs;
    if (rs.phase === 'hang') {
      if (rs.warte > 0) { rs.warte -= dt; rs.wackel = Math.sin(laufT * 40 + o.id) * 0.03; lage(o); return; }
      rs.wackel = rs.rund ? 0 : Math.sin(laufT * 13 + o.id) * 0.12;
      rs.v += rs.a * dt; rs.u -= rs.v * dt;
      var tx = Math.max(-BB / 2 + 4, Math.min(BB / 2 - 4, du.loch.x + rs.ox));
      o.x += (tx - o.x) * Math.min(1, dt * (o.daten.brocken ? 0.9 : 1.4));
      rs.roll += rs.v * dt / Math.max(0.3, o.h * 0.5);
      if (rs.u <= 0) {                                       // unten angekommen → ab jetzt ein ganz normales Ding im Tal
        rs.weit = Math.max(4, Math.min(BT - 30, du.loch.z - BZE + rs.oz));
        var v0 = Math.max(rs.v, 2 * rs.weit / rs.stopp);
        rs.u = 0; rs.phase = 'tal'; rs.v = v0; rs.dec = v0 * v0 / (2 * rs.weit);
        o.skript = false; o.y = 0; o.z = BZE + 0.2; M._indexRein(o);
        if (!cfg.sim && o.h > 1.5 && rummsT <= 0) { rummsT = 0.25; Kl.rumms(Math.min(1, 0.25 + o.h * 0.03)); M.funken(o.x, o.z, Math.max(0.6, o.minBreite * 0.6), 5, 'staub'); }
        rs.vx = (rnd() - 0.5) * 1.5;
      }
      lage(o); return;
    }
    if (rs.phase === 'tal') {
      if (o.zustand !== 0) { rs.phase = 'ruht'; return; }      // das Loch hat es erwischt
      M._indexRaus(o);
      rs.v = Math.max(0, rs.v - rs.dec * dt);
      o.z = Math.min(BT / 2 - o.rad, o.z + rs.v * dt); o.x = Math.max(-BB / 2 + o.rad, Math.min(BB / 2 - o.rad, o.x + rs.vx * dt * (rs.v > 0 ? 1 : 0)));
      rs.roll += rs.v * dt / Math.max(0.3, o.h * 0.5);
      if (rs.v <= 0.05) { rs.phase = 'ruht'; rs.roll = rs.rund ? rs.roll : 0; rs.wackel = 0; }
      else rs.wackel = rs.rund ? 0 : Math.sin(laufT * 11 + o.id) * 0.08 * Math.min(1, rs.v / 6);
      lage(o);
      M._indexRein(o);
    }
  }
  function schritt(dt) {
    laufT += dt; seit += dt; rummsT -= dt;
    var r = du.loch.rSicht;
    if (naechste < wellen.length) {
      var w = wellen[naechste], bereit = 2 * r >= w.m * 1.15;
      if (naechste === 0 ? laufT > (cfg.sim || vorschau ? 0.9 : 1.9) : ((bereit && seit > 3.5) || seit > (w.brocken ? 14 : 11))) welleLos(w);
    }
    wellen.forEach(function (w) {
      if (!w.los) return;
      w.t += dt;
      w.dinge.forEach(function (o) { if (o.rs.phase === 'hang' || o.rs.phase === 'tal') schrittDing(o, dt); });
    });
    if (aktivW && aktivW.dinge.every(function (o) { return o.rs.phase !== 'hang'; })) aktivW = null;
  }
  /* 🎬 der Riesen-Brocken: kurz von der Seite zuschauen, wie er den Berg herunterdonnert */
  var intro = (!vorschau && !cfg.sim) ? { zeit: 0 } : null;
  M.kamNeigung = 0.8;                                         // flacher Blick: man sieht den Berg und was herunterkommt
  function kamera(dt) {
    // 🎬 zu Beginn: erst einmal den ganzen Berg zeigen (mit allem, was gleich herunterrutscht), dann hinunter zum Loch
    if (intro) {
      intro.zeit += dt;
      if (intro.zeit < 3.3) { M.kameraFilm(du.loch.x * 0.5, 62, BZE + 120, 0, 38, BZE - 130, dt, intro.zeit < 0.2 ? 30 : 2.2); return true; }
      intro = null;
    }
    if (!film) return false;
    var o = film.o; film.zeit += dt;
    if (o.zustand === 4 || film.zeit > 9 || (o.rs.phase !== 'hang' && o.rs.phase !== 'wartet' && (film.nach = (film.nach || 0) + dt) > 1.2)) { film = null; return false; }
    var gr = Math.max(o.h, o.minBreite);
    M.kameraFilm(o.x + gr * 3.2, o.y + gr * 1.6, o.z + gr * 3.4, o.x, o.y + gr * 0.4, o.z, dt, 2.2);
    if (!cfg.sim && o.rs.phase === 'hang') {
      M.ruetteln = Math.max(M.ruetteln || 0, 0.3);
      film.staub = (film.staub || 0) - dt;
      if (film.staub <= 0) { film.staub = 0.07; M.funken(o.x, o.z + gr * 0.3, gr * 0.55, 6, 'staub'); }
      // der Brocken hüpft über Buckel
      var hb = Math.abs(Math.sin(o.rs.roll * 0.5)) * gr * 0.06; o.y += hb; M._zeichne(o);
      if (hb < gr * 0.004 && (film.bums = (film.bums || 0) - dt) <= 0) { film.bums = 0.5; Kl.rumms(0.7); Kl.vibriere(25); }
    }
    return true;
  }
  return {
    schritt: schritt,
    kamera: kamera,
    gefressen: function (o) {
      if (!o.daten || o.daten.lawine == null) return false;
      var w = wellen[o.daten.lawine]; w.weg++;
      if (!w.geschafft && (w.brocken ? w.weg >= 1 : w.weg >= Math.ceil(w.dinge.length * 0.7))) {
        w.geschafft = true; geschafft++;
        api.taler(2 + w.k);
        if (!cfg.sim) {
          if (w.brocken) {
            Kl.fanfare(); L.feuerwerk(Wz, { raketen: 9, dauer: 2.6 }); L.konfetti(Wz, 90); if (L.ballons) L.ballons(Wz, 9);
            api.meldung('🪨 ¡Te tragaste la Roca Gigante!', 'Ahora todo el valle: ¡come todo lo que puedas!', '#ffd54a'); api.mehrZeit(8);
          } else {
            Kl.trara(w.k >= 3); L.konfetti(Wz, 24 + w.k * 6); api.mehrZeit(3);
            api.meldung('🏔️ ¡Avalancha ' + (w.k + 1) + ' devorada! +' + (2 + w.k) + ' 🪙', 'Tu agujero ya es tan grande como ' + L.sauseVergleich(du.loch.rSicht * 2).name, '#7ee08a');
          }
        }
      }
      return false;
    },
    info: function () { return '🏔️ ' + geschafft + '/' + wellen.length; },
    ziel: function () {
      var lo = du.loch, best = null, bd = 1e9;
      wellen.forEach(function (w) {
        if (!w.los) return;
        w.dinge.forEach(function (o) {
          if (o.zustand !== 0 || o.skript || o.rs.phase === 'hang') return;
          if (2 * lo.rSicht * 0.97 < o.minBreite) return;
          var d = Math.hypot(o.x - lo.x, o.z - lo.z); if (d < bd) { bd = d; best = o; }
        });
      });
      return best && bd < 90 ? { x: best.x, z: best.z } : null;
    },
    neben: function (bw, bh, richtung) {
      if (!aktivW || film) { pfeilT.style.display = 'none'; tagT.style.display = 'none'; return; }
      var txt = aktivW.brocken ? '🪨 ¡Cuidado!' : '🏔️ ¡Avalancha ' + (aktivW.k + 1) + '!';
      if (tagT.textContent !== txt) tagT.textContent = txt;
      var sx = 0, n = 0; aktivW.dinge.forEach(function (o) { sx += o.x; n++; });
      richtung({ x: n ? sx / n : 0, z: BZE + 4, h: 3 }, pfeilT, tagT);
    },
    ergebnis: function () { return { art: 'berg', geschafft: geschafft, von: wellen.length, d: du.loch.rSicht * 2 }; },
    weg: function () { pfeilT.remove(); tagT.remove(); M.kamNeigung = 0; },
    _wellen: wellen
  };
}

function turmLogik(api, M, cfg, welt, du, Kl, Wz) {
  var C = cfg.C || 0.18, tuerme = [];
  (welt.tuerme || []).forEach(function (t, k) { tuerme[k] = { x: t.x, z: t.z, b: t.b, k: k, rund: t.rund, stock: [], zustand: 'steht', sink: 0, v: 0, t: 0, h: 0 }; });
  M.objekte.forEach(function (o) {
    if (!o.daten || o.daten.turm == null) return;
    var t = tuerme[o.daten.turm]; if (!t) return;
    o.y0 = o.y; o.ry0 = o.ry; t.stock.push(o); t.h = Math.max(t.h, o.y + o.h);
  });
  tuerme = tuerme.filter(function (t) { return t && t.stock.length; });
  tuerme.forEach(function (t) {
    t.stock.sort(function (a, b) { return a.y0 - b.y0; });
    t.b = t.stock[0].minBreite;                                         // so rechnet auch „passt rein?“
    // Wachstum: der ganze Turm macht das Loch etwa doppelt so breit wie den Turm – dann passt der nächste (r² wächst um 0,75·b²)
    var proStock = 0.75 * t.b * t.b / (C * t.stock.length);
    t.stock.forEach(function (o) { o.flaeche = proStock; o.zusatz = true; });     // zusatz: zählt nicht zur „% der Welt“ – sonst wäre nach dem letzten Turm schon alles „verputzt“
    t.dauer = 1.4 + 0.3 * t.k;
  });
  M.gesamtFlaeche = M.objekte.reduce(function (a, o) { return a + (o.zustand === 4 || o.extra || o.zusatz ? 0 : o.flaeche); }, 0);
  var gegessen = 0, aktiv = null, film = null, zuGrossT = -9, staubT = 0, knirschN = 0;
  var vorschau = api.vorschau;

  // ☁️ Wolken rund um die hohen Türme (nur Schmuck, wird am Ende weggeräumt)
  // jede Wolke = ein Häufchen aus 5 platten Bällchen (sieht wattig aus statt wie eine Kugel)
  var wolken = [], wGeo = null;
  if (!vorschau) tuerme.forEach(function (t) {
    if (t.h < 60) return;
    wGeo = wGeo || new T.IcosahedronGeometry(1, 2);
    var mat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xc4d2e4, emissiveIntensity: 0.45, transparent: true, opacity: 0.92, depthWrite: false });
    var nW = 6, nB = 5, im = new T.InstancedMesh(wGeo, mat, nW * nB), m4 = new T.Matrix4(), p = new T.Vector3(), sc = new T.Vector3(), qq = new T.Quaternion();
    var yW = t.h * 0.45, gr = t.b * 0.34, rnd = api.rnd;
    for (var i = 0; i < nW; i++) {
      var a = i / nW * PI * 2 + rnd() * 0.6, d = t.b * (0.85 + rnd() * 0.55), cx = t.x + Math.cos(a) * d, cz = t.z + Math.sin(a) * d, cy = yW + (rnd() - 0.5) * gr * 1.2;
      for (var j = 0; j < nB; j++) {
        var g0 = gr * (j === 0 ? 0.95 : 0.5 + rnd() * 0.4), ox = (j === 0 ? 0 : (rnd() - 0.5) * gr * 1.9), oz = (j === 0 ? 0 : (rnd() - 0.5) * gr * 1.3);
        p.set(cx + ox, cy + (j === 0 ? gr * 0.12 : (rnd() - 0.3) * gr * 0.25), cz + oz); sc.set(g0 * 1.25, g0 * 0.62, g0 * 1.1);
        m4.compose(p, qq, sc); im.setMatrixAt(i * nB + j, m4);
      }
    }
    im.frustumCulled = false; im.renderOrder = 5; M.szene.add(im);
    wolken.push({ mesh: im, y: yW, gr: gr, t: t });
  });

  // 🏙️ Pfeil + Schild zum nächsten Turm
  var pfeilT = h('div', { class: 'ln-pfeil ln-pfeil-mini' }, h('i'), h('b', { text: '🏙️' }));
  var tagT = h('div', { class: 'ln-name ln-turm-tag', text: '🏙️', style: { display: 'none' } });
  if (!vorschau) { api.ui.appendChild(pfeilT); api.ui.appendChild(tagT); }

  function naechster() { for (var i = 0; i < tuerme.length; i++) if (tuerme[i].zustand !== 'weg') return tuerme[i]; return null; }
  function passt(t) { return 2 * du.loch.rSicht * 0.97 >= t.b; }
  function hoeheRest(t) { var top = 0; t.stock.forEach(function (o) { if (o.zustand !== 4) top = Math.max(top, o.y + o.h); }); return top; }
  function kamHoehe() { var cam = M.kamera, asp = cam.aspect; return (du.loch.rSicht * 8.5 + 7) * (asp < 1 ? 1.35 / Math.max(0.55, asp) * 0.75 : 1); }

  function sinkStart(t) {
    t.zustand = 'sinkt'; t.t = 0; t.v = 0; aktiv = t;
    var hr = hoeheRest(t), dauer = t.dauer;
    t.vMax = (hr + t.b * 0.6) / Math.max(0.8, dauer - 0.3);
    Kl.grollen(dauer + 0.6, 0.45 + 0.08 * t.k); Kl.rumms(0.5 + 0.07 * t.k); Kl.vibriere([40, 30, 70]);
    M.ruetteln = Math.max(M.ruetteln || 0, t.b * 0.02);
    if (!vorschau && !cfg.sim && hr > kamHoehe() * 0.5) {
      var cam = M.kamera;
      film = { t: t, a0: Math.atan2(cam.position.z - t.z, cam.position.x - t.x), zeit: 0 };
    }
    if (!cfg.sim) api.meldung('🏙️ Torre ' + (t.k + 1) + ' ¡se hunde!', t.k >= tuerme.length - 1 ? '¡La más grande de todas!' : 'Piso a piso …', '#ffd54a');
  }
  function turmWeg(t) {
    t.zustand = 'weg'; gegessen++; aktiv = null;
    var taler = 3 + t.k; api.taler(taler); api.mehrZeit(gegessen === tuerme.length ? 8 : 3);     // jeder Turm schenkt etwas Zeit
    var v = L.sauseVergleich(Math.max(du.loch.rSicht * 2, t.b * 2));     // das Loch wächst gerade noch – so groß wird es gleich
    Kl.trara(t.k >= 3); Kl.vibriere([50, 30, 90]);
    if (!cfg.sim) {
      L.feuerwerk(Wz, { raketen: 3 + Math.min(6, t.k), dauer: 1.2 + t.k * 0.15 }); L.konfetti(Wz, 30 + t.k * 6);
      if (gegessen === tuerme.length) { Kl.fanfare(); if (L.ballons) L.ballons(Wz, 9); api.meldung('🌆 ¡Te tragaste todas las torres!', 'Ahora toda la ciudad: ¡come todo lo que puedas!', '#ffd54a'); }
      else api.meldung('🏙️ Torre ' + (t.k + 1) + ' ¡tragada! +' + taler + ' 🪙', 'Tu agujero ya es tan grande como ' + v.name + ' ' + v.sym, '#7ee08a');
    }
  }

  function schritt(dt) {
    var lo = du.loch, r = lo.rSicht;
    // Turm anfangen? (nur einer auf einmal)
    if (!aktiv) {
      for (var i = 0; i < tuerme.length; i++) {
        var t = tuerme[i]; if (t.zustand !== 'steht') continue;
        var d = Math.hypot(lo.x - t.x, lo.z - t.z);
        if (passt(t) && d < r * 0.75 + t.b * 0.15) { sinkStart(t); break; }
        if (!passt(t) && d < r + t.b * 0.55 && api.laufzeit() - zuGrossT > 2.6 && !cfg.sim) {      // zu groß: Turm wackelt, Schild sagt warum
          zuGrossT = api.laufzeit(); t.wackel = 0.6;
          api.plus(t.x, Math.min(hoeheRest(t), t.b * 2), t.z, '💪 ¡Aún es muy grande!', false);
        }
      }
    }
    // zu große Türme wackeln kurz
    tuerme.forEach(function (t) {
      if (t.zustand !== 'steht' || !t.wackel) return;
      t.wackel = Math.max(0, t.wackel - dt);
      var w = Math.sin(api.laufzeit() * 30) * 0.012 * (t.wackel / 0.6);
      t.stock.forEach(function (o) { var yc = o.y0 + o.h * 0.5; o.x = t.x + yc * w; _eu.set(0, o.ry0, -w); o.q.setFromEuler(_eu); M._zeichne(o); });
    });
    if (!aktiv) return;
    // ⬇️ der Turm sinkt: das Loch wird in die Mitte gezogen, alles rattert, staubt und klirrt
    var t2 = aktiv; t2.t += dt;
    lo.x += (t2.x - lo.x) * Math.min(1, dt * 5); lo.z += (t2.z - lo.z) * Math.min(1, dt * 5);
    t2.v = t2.vMax * Math.min(1, 0.25 + t2.t / 0.5); t2.sink += t2.v * dt;
    var th1 = Math.sin(t2.t * 9.3) * 0.010 + Math.sin(t2.t * 3.1) * 0.008, th2 = Math.cos(t2.t * 7.7) * 0.009 + Math.sin(t2.t * 2.3) * 0.006;
    var rest = 0, tief = -Math.min(r * 0.9, t2.b * 0.8);
    t2.stock.forEach(function (o) {
      if (o.zustand === 4) return;
      o.y = o.y0 - t2.sink;
      var yc = Math.max(0, o.y + o.h * 0.5), jit = t2.b * 0.006;
      o.x = t2.x + yc * th1 + (Math.random() - 0.5) * jit; o.z = t2.z + yc * th2 + (Math.random() - 0.5) * jit;
      _eu.set(th2, o.ry0 + (Math.random() - 0.5) * 0.01, -th1); o.q.setFromEuler(_eu);
      M._zeichne(o);
      if (o.y + o.h < tief) {                              // ganz unten angekommen → verschluckt
        M._gefressen(o, lo);
        if (!cfg.sim) { M.funken(t2.x, t2.z, t2.b * 0.45, 3, 'glas', 0.3); if (++knirschN % 2 === 0) Kl.knirsch(0.5 + 0.06 * t2.k); if (knirschN % 5 === 0) Kl.vibriere(12); }
      } else rest++;
    });
    if (!cfg.sim) {
      staubT -= dt;
      if (staubT <= 0) { staubT = 0.09; M.funken(t2.x, t2.z, t2.b * 0.62, 7, 'staub'); }
      M.ruetteln = Math.max(M.ruetteln || 0, t2.b * 0.006);
    }
    if (!rest) turmWeg(t2);
  }

  /* 🎬 Film-Kamera: von der Seite zuschauen, wie der Turm versinkt – danach gleitet die normale Kamera zurück */
  function kamera(dt) {
    if (!film) return false;
    var t = film.t; film.zeit += dt;
    var hr = Math.max(t.b * 1.4, hoeheRest(t)), dist = hr * 0.95 + t.b * 1.3, a = film.a0 + film.zeit * 0.22;
    M.kameraFilm(t.x + Math.cos(a) * dist, hr * 0.5 + t.b * 0.5, t.z + Math.sin(a) * dist, t.x, hr * 0.38, t.z, dt, 2.4);
    if (t.zustand === 'weg') { film.nach = (film.nach || 0) + dt; if (film.nach > 0.5) film = null; }
    return true;
  }

  function wolkenSchritt() {
    if (!wolken.length) return;
    var camY = M.kamera.position.y;
    wolken.forEach(function (w) {
      var op = Math.max(0, Math.min(0.9, (camY - w.y - w.gr * 1.2) / (w.gr * 2.5)));
      if (w.t.zustand === 'weg') op = Math.min(op, w.mesh.material.opacity - 0.02);   // nach dem Turm lösen sich die Wolken langsam auf
      w.mesh.material.opacity = Math.max(0, op); w.mesh.visible = op > 0.02;
    });
  }

  return {
    schritt: function (dt) { schritt(dt); },
    kamera: function (dt) { wolkenSchritt(); return kamera(dt); },
    gefressen: function (o) {
      if (!o.daten || o.daten.turm == null) return false;
      return true;                                          // Klang/Funken macht der Turm selbst (sonst zu viel Lärm)
    },
    info: function () { return '🏙️ ' + gegessen + '/' + tuerme.length; },
    ziel: function () { var t = naechster(); return t && !aktiv && passt(t) ? { x: t.x, z: t.z } : null; },
    neben: function (bw, bh, richtung) {
      var t = naechster();
      if (!t || aktiv || film) { pfeilT.style.display = 'none'; tagT.style.display = 'none'; return; }
      var ok = passt(t), txt = ok ? '🏙️ ¡Adentro!' : '🏙️ Torre ' + (t.k + 1);
      if (tagT.textContent !== txt) tagT.textContent = txt;
      tagT.classList.toggle('ln-jetzt', ok);
      richtung({ x: t.x, z: t.z, h: Math.min(hoeheRest(t), t.b * 1.6) }, pfeilT, tagT);
    },
    ergebnis: function () { return { art: 'turm', geschafft: gegessen, von: tuerme.length, d: du.loch.rSicht * 2 }; },
    weg: function () {
      wolken.forEach(function (w) { M.szene.remove(w.mesh); w.mesh.material.dispose(); }); wolken = [];
      if (wGeo) { wGeo.dispose(); wGeo = null; }
      pfeilT.remove(); tagT.remove();
    },
    _tuerme: tuerme
  };
}
})();
/* 🕳️ Loch Nimmersatt – Teil 10c: die weite Welt
   💥 Durchbruch: Hinter dem Zaun liegt schon die nächste, größere Welt (alles darin ist 1,5- bis 3,5-mal so groß).
      Ist der Riese geschluckt, wackelt der Zaun, kippt um – und das Loch darf weiter. Dort wartet ein 👑 Mega-Riese.
   🏞️ Landschaft: Rund um jede Welt Hügel, Wald, Skyline, Meer oder Planeten statt leerem Rand.
   Alles ohne Physik und ohne Schatten (schont das Handy). */
(function () {
'use strict';
var L = window.LochTeile, PI = Math.PI;

/* Welche Welt liegt hinter dem Zaun? (die „nächstgrößere“) */
var NACHBAR = { obst: 'hof', strand: 'dorf', zimmer: 'obst', dorf: 'stadt', suess: 'rummel', rummel: 'suess', spielplatz: 'dorf',
  baustelle: 'stadt', supermarkt: 'stadt', hof: 'dorf', bahnhof: 'stadt', weihnacht: 'dorf', weltraum: 'weltraum', stadt: 'stadt' };
L.NACHBAR = NACHBAR;

function bbox(typ) { return L.geometrie(L.TYPEN[typ]).boundingBox; }
function minB(o) { var b = bbox(o.typ); return Math.min(b.max.x - b.min.x, b.max.z - b.min.z) * (o.s || 1); }
function maxB(o) { var b = bbox(o.typ); return Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * (o.s || 1); }

/* Ab Level 3 hat jedes normale Level einen Durchbruch – die 🏙️ Endlos-Stadt besteht nur daraus */
L.ringErlaubt = function (cfg) {
  if (cfg.vorschau || cfg.ohneRing || cfg.spielart || cfg.gabel) return false;     // 🧭 Spielarten haben ihre eigenen Ziele
  if (cfg.endlosRinge) return true;
  return cfg.modus === 'abenteuer' && (cfg.level || 0) >= 3 && !!NACHBAR[cfg.thema] && !!L.THEMEN[NACHBAR[cfg.thema]];
};
/* Welche Welt kommt hinter Zaun Nr. nr? Normal: die Nachbar-Welt. Endlos-Stadt: bunt gemischt (nie kurz hintereinander dieselbe) */
L.ringThema = function (cfg, nr) {
  if (!cfg.endlosRinge) return NACHBAR[cfg.thema];
  if (!cfg._ringFolge) {
    var rnd = L.zufall((cfg.seed || 1) * 13 + 5), alle = L.THEMEN_REIHE.filter(function (k) { return !!L.THEMEN[k]; }), f = [], vor = [cfg.thema];
    for (var i = 0; i < 60; i++) {
      var k, n = 0; do { k = alle[Math.floor(rnd() * alle.length)]; n++; } while (vor.indexOf(k) >= 0 && n < 40);
      f.push(k); vor.push(k); if (vor.length > 3) vor.shift();
    }
    cfg._ringFolge = f;
  }
  return cfg._ringFolge[(nr - 1) % cfg._ringFolge.length];
};

/* Eine Nachbar-Welt bauen, groß machen und als Ring um das Feld B × T2 legen.
   p = { B, T2, wIn (Breite des Riesen innen), thema, seed, stimmung, nr } → { objekte, ring } */
function ringErzeugen(p) {
  var nk = p.thema, B = p.B, T2 = p.T2, nr = p.nr || 1;
  var nw = L.baueWelt(nk, p.seed, p.stimmung, 0);
  var bN = nw.objekte.filter(function (o) { return o.boss; })[0];
  var wIn = p.wIn || B * 0.08, wN = bN ? minB(bN) : nw.groesse[0] * 0.08;
  var Bn = nw.groesse[0], Tn = nw.groesse[1];
  var f = Math.max(1.5, Math.min(3.5, 2 * wIn / wN));
  if (Bn * f < B * 1.8) f = B * 1.8 / Bn;                                        // der Ring soll richtig Platz haben
  if (Tn * f < T2 * 1.8) f = T2 * 1.8 / Tn;
  var gF = p.grenzeF || 2.6;            // Endlos-Stadt: schmalere Ringe (geht flotter, schont das Handy)
  var Bo = Math.min(Bn * f, B * gF), To = Math.min(Tn * f, T2 * gF);
  var rnd = L.zufall(p.seed * 7 + 3), frei = 2 + B * 0.015, krume = wIn * 0.12;
  var neu = [], riese = null;
  nw.objekte.forEach(function (o) {
    var q = { typ: o.typ, x: o.x * f, z: o.z * f, y: (o.y || 0) * f, ry: o.ry, s: (o.s || 1) * f, farbe: o.farbe, gold: o.gold, zusatz: true, skript: true, daten: { ring: nr } };
    if (o.boss) { riese = q; return; }
    var rr = maxB(q) * 0.5;
    if (Math.abs(q.x) + rr > Bo / 2 - 1 || Math.abs(q.z) + rr > To / 2 - 1) return;                          // ragt hinaus
    if (Math.abs(q.x) - rr < B / 2 + frei && Math.abs(q.z) - rr < T2 / 2 + frei) return;                     // im alten Feld / am Zaun
    if (maxB(q) < krume && rnd() < 0.6) return;                                                              // weniger Krümel (Handy)
    neu.push(q);
  });
  // 👑 Mega-Riese: mitten ins Band – beim 1. Ring hinten (gegenüber vom Start), danach reihum rechts, vorn, links
  if (riese) {
    var seite = (nr - 1) % 4, quer = seite % 2 === 1;
    var band = (quer ? (Bo - B) : (To - T2)) / 2 - frei * 2, gr = maxB(riese);
    if (gr > band * 0.8) riese.s *= band * 0.8 / gr;
    var mitte = quer ? B / 2 + frei + (Bo - B) / 4 : T2 / 2 + frei + (To - T2) / 4;
    riese.x = seite === 1 ? mitte : seite === 3 ? -mitte : 0; riese.z = seite === 0 ? -mitte : seite === 2 ? mitte : 0;
    riese.daten.riese = 1; riese.y = 0;
    var rr2 = maxB(riese) * 0.55;
    neu = neu.filter(function (q) { return Math.hypot(q.x - riese.x, q.z - riese.z) > rr2 + maxB(q) * 0.5; });
    neu.push(riese);
  }
  return { objekte: neu, ring: { groesse: [Bo, To], innen: [B, T2], boden: nw.boden, ausschnitt: [Bo / (Bn * f), To / (Tn * f)], f: f, thema: nk, nr: nr,
    name: L.THEMEN[nk].name, symbol: L.THEMEN[nk].symbol, riese: riese ? riese.typ : null, rieseBreite: riese ? minB(riese) : null, anzahl: neu.length, umland: nw.umland } };
}
L.ringErzeugen = ringErzeugen;

/* Der 1. Ring wird gleich mit der Welt gebaut (vor M.ladeWelt) */
L.ringBauen = function (welt, cfg) {
  var nk = L.ringThema(cfg, 1); if (!nk || !L.THEMEN[nk]) return null;
  var bIn = welt.objekte.filter(function (o) { return o.boss; })[0];
  var r = ringErzeugen({ B: welt.groesse[0], T2: welt.groesse[1], wIn: bIn ? minB(bIn) : null, thema: nk, seed: (cfg.seed || 1) * 3 + 101, stimmung: cfg.stimmung, nr: 1, grenzeF: cfg.endlosRinge ? 2.1 : 2.6 });
  welt.objekte = welt.objekte.concat(r.objekte);
  welt.ring = r.ring;
  if (r.ring.umland != null) welt.umland = r.ring.umland;
  return welt.ring;
};

/* ============================ 🏞️ Landschaft rund um die Welt ============================ */
function familie(thema, stimmung) {
  var f = { obst: 'gruen', dorf: 'gruen', hof: 'gruen', spielplatz: 'gruen', rummel: 'gruen', sause_domino: 'gruen',
    stadt: 'stadt', baustelle: 'stadt', supermarkt: 'stadt', bahnhof: 'stadt', sause_turm: 'stadt',
    strand: 'meer', weltraum: 'all', zimmer: 'zimmer', suess: 'suess', weihnacht: 'schnee' }[thema] || 'gruen';
  if (stimmung === 'winter' && (f === 'gruen' || f === 'meer')) f = 'schnee';
  return f;
}
var FARBEN = {
  gruen: { nah: 0x74b947, mitte: 0x4f9a3c, weit: 0x7f9fb0, fels: 0x8a8f86, gipfel: 0xeef3f7, hoch: 0.22 },
  schnee: { nah: 0xe8eef3, mitte: 0xd6e2ea, weit: 0xa9bccb, fels: 0x8b96a3, gipfel: 0xffffff, hoch: 0.42 },
  stadt: { nah: 0x6b7077, mitte: 0x7d838b, weit: 0x9aa6b4, fels: 0x9aa6b4, gipfel: 0x9aa6b4, hoch: 0.03 },
  meer: { nah: 0x3fa7d6, mitte: 0x2f8fc4, weit: 0x5aa9d4, fels: 0x2f8fc4, gipfel: 0x2f8fc4, hoch: 0 },
  all: { nah: 0x8b8896, mitte: 0x77748a, weit: 0x5e5b78, fels: 0x6c6883, gipfel: 0x9a96b0, hoch: 0.12 },
  zimmer: { nah: 0xc99760, mitte: 0xbb8a56, weit: 0xb3824f, fels: 0xb3824f, gipfel: 0xb3824f, hoch: 0 },
  suess: { nah: 0xffcfe4, mitte: 0xf7a8cf, weit: 0xd9a6e8, fels: 0xf4c2dc, gipfel: 0xffffff, hoch: 0.26 }
};
var FELD = { gruen: [0xd9c35a, 0x8cc455, 0x5f9e3c, 0xc7d36a, 0x6fae48], schnee: [0xf2f6f9, 0xe3ebf1, 0xd5e1ea], suess: [0xffd6ea, 0xd8f2ff, 0xfff1c2, 0xe9d9ff] };
function farbe(T, hex) { return new T.Color(hex); }
function glatt(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

L.kulisseAllg = function (T, mo) {
  var w = mo.welt; if (!w) return null;
  var ring = w.ring, th = ring ? ring.thema : w.thema, fm = familie(th, w.stimmung), Fb = FARBEN[fm];
  var aw = ring ? ring.groesse[0] : w.groesse[0], at = ring ? ring.groesse[1] : w.groesse[1];
  var gr = Math.max(aw, at), nacht = (w.nacht || 0) > 0.5, rnd = L.zufall(Math.round(aw * 13 + at * 7) + (th || '').length * 31);
  var g = new T.Group(); g.name = 'kulisse';
  var umFarbe = w.umland != null ? w.umland : Fb.nah;
  /* --- 1) Gelände: Schürze von der Feldkante bis weit hinaus, ganz sanft ansteigend --- */
  var NA = 128, NR = 28, Rweit = gr * 7, Hmax = gr * Fb.hoch, pos = [], col = [], idx = [], c = new T.Color();
  var cNah = farbe(T, umFarbe), cMit = farbe(T, Fb.mitte), cWeit = farbe(T, Fb.weit), cFels = farbe(T, Fb.fels), cGipf = farbe(T, Fb.gipfel);
  var cFeld = (FELD[fm] || []).map(function (x) { return farbe(T, w.stimmung === 'herbst' && fm === 'gruen' ? [0xc9a23f, 0xa8862f, 0x8fa641, 0xb87a3a][FELD[fm].indexOf(x) % 4] : x); });
  function d0(a) { var ca = Math.abs(Math.cos(a)), sa = Math.abs(Math.sin(a)); return Math.min(ca > 1e-4 ? aw / 2 / ca : 1e9, sa > 1e-4 ? at / 2 / sa : 1e9) + 0.6; }
  function hoeheBei(a, u) {
    if (!Hmax) return 0;
    var n = 0.62 + 0.24 * Math.sin(a * 3 + 1.7) * Math.cos(a * 5 + 0.3) + 0.14 * Math.sin(a * 11 + u / gr * 2.1);
    return Hmax * glatt(gr * 0.05, gr * 1.6, u) * n * (1 + 0.35 * Math.sin(u / gr * 3.3 + a * 2));
  }
  for (var j = 0; j <= NR; j++) {
    var t = j / NR;
    for (var i = 0; i < NA; i++) {
      var a = i / NA * PI * 2, dd = d0(a), d = dd + (Rweit - dd) * Math.pow(t, 2.3), u = d - dd, hh = hoeheBei(a, u);
      pos.push(Math.cos(a) * d, j === 0 ? 0 : hh, Math.sin(a) * d);
      var k1 = glatt(0, gr * 0.5, u), k2 = glatt(gr * 0.8, gr * 3, u);
      c.copy(cNah).lerp(cMit, k1);
      if (FELD[fm]) {      // 🌾 bunte Felder hinter dem Wald (Flickenteppich)
        var zelle = Math.abs(Math.floor(a / (PI * 2) * 36) * 7919 + Math.floor(u / (gr * 0.16)) * 104729) % FELD[fm].length;
        c.lerp(cFeld[zelle], 0.6 * glatt(gr * 0.3, gr * 0.42, u));
      }
      c.lerp(cWeit, k2);
      if (Hmax) { var rel = hh / Hmax; if (rel > 0.55) c.lerp(cFels, glatt(0.55, 0.8, rel) * 0.8); if (rel > 0.78 && fm !== 'stadt') c.lerp(cGipf, glatt(0.78, 0.95, rel)); }
      col.push(c.r, c.g, c.b);
    }
  }
  for (j = 0; j < NR; j++) for (i = 0; i < NA; i++) {
    var p0 = j * NA + i, p1 = j * NA + (i + 1) % NA, p2 = p0 + NA, p3 = p1 + NA;
    idx.push(p0, p1, p2, p1, p3, p2);          // Vorderseite nach oben
  }
  var sg = new T.BufferGeometry();
  sg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); sg.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  sg.setIndex(idx); sg.computeVertexNormals();
  var schuerze = new T.Mesh(sg, new T.MeshLambertMaterial({ vertexColors: true }));
  schuerze.position.y = -0.03; g.add(schuerze);
  function aufHang(a, u) { var dd = d0(a), d = dd + u; return { x: Math.cos(a) * d, z: Math.sin(a) * d, y: hoeheBei(a, u) - 0.03, a: a, u: u }; }
  function inst(geo, mat, liste, fn) {
    if (!liste.length) return;
    var m = new T.InstancedMesh(geo, mat, liste.length), M4 = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), p = new T.Vector3(), e = new T.Euler(), cc = new T.Color();
    liste.forEach(function (o, n) { var r = fn(o, n, p, s, e, cc); q.setFromEuler(e); M4.compose(p, q, s); m.setMatrixAt(n, M4); if (r != null) m.setColorAt(n, cc.set(r)); });
    m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; g.add(m); return m;
  }
  var eins = new T.Euler();
  /* --- 2) was drauf steht – je nach Welt --- */
  if (fm === 'gruen' || fm === 'schnee' || fm === 'suess') {
    // 🌳 dichter Waldgürtel direkt am Rand (die Welt liegt wie auf einer Lichtung), dahinter lockerer Wald + Höfe
    var baeume = [], hausL = [], umfang = 2 * (aw + at);
    var dichtN = 1100; void umfang;
    for (var b = 0; b < dichtN; b++) {
      var ab = rnd() * PI * 2, ub = gr * (0.012 + Math.pow(rnd(), 1.4) * 0.3), pb = aufHang(ab, ub);
      baeume.push({ p: pb, s: gr * (0.016 + rnd() * 0.012) * (1 + ub / gr * 1.2), f: rnd(), rund: fm !== 'schnee' && rnd() < 0.7 });
    }
    for (b = 0; b < 500; b++) {
      ab = rnd() * PI * 2; ub = gr * (0.3 + Math.pow(rnd(), 1.5) * 2.4); pb = aufHang(ab, ub);
      if (Hmax && pb.y > Hmax * 0.7 && fm !== 'suess') continue;               // keine Bäume auf dem Gipfel
      baeume.push({ p: pb, s: gr * (0.02 + rnd() * 0.015) * (1 + ub / gr * 0.6), f: rnd(), rund: fm !== 'schnee' && rnd() < 0.5 });
    }
    for (b = 0; b < (fm === 'suess' ? 0 : 40); b++) { var ah = rnd() * PI * 2, uh = gr * (0.36 + rnd() * 0.8); hausL.push({ p: aufHang(ah, uh), s: gr * (0.016 + rnd() * 0.01), f: rnd() }); }
    var stamm = new T.CylinderGeometry(0.12, 0.16, 1, 5, 1, true); stamm.translate(0, 0.5, 0);      // wenig Dreiecke: schont das Handy
    var kegel = new T.ConeGeometry(0.55, 1.6, 6, 1, true); kegel.translate(0, 1.5, 0);
    var kugel = new T.IcosahedronGeometry(0.66, 0); kugel.translate(0, 1.35, 0);
    var kronenF = fm === 'suess' ? [0xff5fa2, 0x7ad8ff, 0xffd34a, 0xa77bff, 0x6fe0a0] : fm === 'schnee' ? [0xe9f1f6, 0xd7e6ee, 0xdbe8ef, 0x4f7f5c] : (w.stimmung === 'herbst' ? [0xe65100, 0xf9a825, 0xd84315, 0x6d9a3a, 0xc2562f] : [0x3f8f3a, 0x2f7a33, 0x4f9a3c, 0x5aa646, 0x6bb04a]);
    var rundL = baeume.filter(function (o) { return o.rund; }), spitzL = baeume.filter(function (o) { return !o.rund; });
    function baumLage(o, n, p, s, e) { p.set(o.p.x, o.p.y, o.p.z); s.set(o.s, o.s * (fm === 'suess' ? 1.4 : 1), o.s); e.set(0, o.f * 6, 0); }
    inst(stamm, new T.MeshLambertMaterial({ color: fm === 'suess' ? 0xffffff : 0x7a5132 }), baeume, function (o, n, p, s, e) { baumLage(o, n, p, s, e); return null; });
    inst(kugel, new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), rundL, function (o, n, p, s, e) { baumLage(o, n, p, s, e); return kronenF[Math.floor(o.f * kronenF.length)]; });
    inst(kegel, new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), spitzL, function (o, n, p, s, e) { baumLage(o, n, p, s, e); return fm === 'schnee' ? kronenF[Math.floor(o.f * kronenF.length)] : [0x2f6f3a, 0x3a7d42, 0x2a6334][Math.floor(o.f * 3)]; });
    if (hausL.length) {
      var haus = new T.BoxGeometry(1, 0.8, 1.3); haus.translate(0, 0.4, 0);
      var dach = new T.ConeGeometry(0.95, 0.6, 4); dach.rotateY(PI / 4); dach.scale(1, 1, 1.35); dach.translate(0, 1.1, 0);
      inst(haus, new T.MeshLambertMaterial({ color: 0xffffff }), hausL, function (o, n, p, s, e) { p.set(o.p.x, o.p.y, o.p.z); s.set(o.s, o.s, o.s); e.set(0, o.f * 6, 0); return [0xf4ead8, 0xffffff, 0xf0d9b5, 0xe9c9a5][Math.floor(o.f * 4)]; });
      inst(dach, new T.MeshLambertMaterial({ color: 0xffffff }), hausL, function (o, n, p, s, e) { p.set(o.p.x, o.p.y, o.p.z); s.set(o.s, o.s, o.s); e.set(0, o.f * 6, 0); return fm === 'schnee' ? 0xffffff : [0xb5452f, 0x8e3a2a, 0x6b4a3a, 0xc2562f][Math.floor(o.f * 4)]; });
    }
  } else if (fm === 'stadt') {
    // 🏙️ Skyline im Dunst: Hochhäuser in Bändern, nach außen höher
    var cv = document.createElement('canvas'); cv.width = 32; cv.height = 64; var gx = cv.getContext('2d', { willReadFrequently: true });
    gx.fillStyle = '#ffffff'; gx.fillRect(0, 0, 32, 64);
    for (var fy = 0; fy < 8; fy++) for (var fx = 0; fx < 4; fx++) { gx.fillStyle = nacht ? (Math.random() < 0.55 ? '#ffd98a' : '#3a4256') : '#8fb4d8'; gx.fillRect(2 + fx * 8, 3 + fy * 8, 5, 5); }
    var ftex = new T.CanvasTexture(cv); ftex.colorSpace = T.SRGBColorSpace; ftex.wrapS = ftex.wrapT = T.RepeatWrapping; ftex.repeat.set(3, 9);
    var turmL = [];
    for (b = 0; b < 240; b++) {       // erst ein Streifen freies Land, dann die Skyline – nach außen immer höher, wie auf einem Raster
      var at2 = rnd() * PI * 2, ut = gr * (0.14 + Math.pow(rnd(), 1.2) * 1.9), pt = aufHang(at2, ut);
      turmL.push({ p: pt, b: gr * (0.025 + rnd() * 0.03), h: gr * (0.03 + rnd() * 0.13) * (0.45 + ut / gr * 0.75), f: rnd() });
    }
    var tg = new T.BoxGeometry(1, 1, 1); tg.translate(0, 0.5, 0);
    var tm = new T.MeshLambertMaterial({ color: 0xffffff, map: ftex, emissive: nacht ? 0xffffff : 0x000000, emissiveMap: nacht ? ftex : null, emissiveIntensity: nacht ? 0.55 : 0 });
    inst(tg, tm, turmL, function (o, n, p, s, e) { p.set(o.p.x, o.p.y, o.p.z); s.set(o.b, o.h, o.b * (0.8 + o.f * 0.5)); e.set(0, o.f < 0.5 ? 0 : PI / 2, 0); return [0xa9b8ca, 0x96a7bc, 0xb9c5d3, 0xc8c2b6, 0x8c9db3][Math.floor(o.f * 5)]; });
    var spitz = new T.ConeGeometry(0.35, 1, 4); spitz.translate(0, 0.5, 0);
    var hoheL = turmL.filter(function (o) { return o.h > gr * 0.15; });
    inst(spitz, new T.MeshLambertMaterial({ color: 0x9fb0c4 }), hoheL, function (o, n, p, s, e) { p.set(o.p.x, o.p.y + o.h, o.p.z); s.set(o.b, o.b * 1.6, o.b); e.set(0, PI / 4, 0); return null; });
  } else if (fm === 'meer') {
    // 🏝️ Meer mit Inseln, Palmen und Segelbooten
    var inseln = [];
    for (b = 0; b < 26; b++) { var ai = rnd() * PI * 2, ui = gr * (0.15 + rnd() * 2.2); inseln.push({ p: aufHang(ai, ui), r: gr * (0.04 + rnd() * 0.07), f: rnd() }); }
    var ig = new T.SphereGeometry(1, 20, 10, 0, PI * 2, 0, PI / 2);
    inst(ig, new T.MeshLambertMaterial({ color: 0xffffff }), inseln, function (o, n, p, s, e) { p.set(o.p.x, -0.4, o.p.z); s.set(o.r, o.r * 0.22, o.r * (0.7 + o.f * 0.5)); e.set(0, o.f * 6, 0); return 0xf2d79b; });
    inst(ig, new T.MeshLambertMaterial({ color: 0xffffff }), inseln, function (o, n, p, s, e) { p.set(o.p.x, -0.2, o.p.z); s.set(o.r * 0.7, o.r * 0.3, o.r * (0.7 + o.f * 0.5) * 0.7); e.set(0, o.f * 6, 0); return 0x5fae4a; });
    var palmen = [];
    inseln.forEach(function (o) { for (var pz = 0; pz < 3; pz++) { var aa = rnd() * PI * 2, dd = o.r * 0.4 * rnd(); palmen.push({ x: o.p.x + Math.cos(aa) * dd, z: o.p.z + Math.sin(aa) * dd, y: o.r * 0.25, s: o.r * (0.1 + rnd() * 0.06), f: rnd() }); } });
    var pst = new T.CylinderGeometry(0.08, 0.12, 1.6, 5); pst.translate(0, 0.8, 0);
    var pkr = new T.SphereGeometry(0.6, 8, 5); pkr.scale(1, 0.35, 1); pkr.translate(0, 1.6, 0);
    inst(pst, new T.MeshLambertMaterial({ color: 0x9a7246 }), palmen, function (o, n, p, s, e) { p.set(o.x, o.y, o.z); s.set(o.s, o.s, o.s); e.set((o.f - 0.5) * 0.4, 0, 0); return null; });
    inst(pkr, new T.MeshLambertMaterial({ color: 0x3f9a3a }), palmen, function (o, n, p, s, e) { p.set(o.x, o.y, o.z); s.set(o.s, o.s, o.s); e.set((o.f - 0.5) * 0.4, 0, 0); return null; });
    var boote = [];
    for (b = 0; b < 18; b++) boote.push({ p: aufHang(rnd() * PI * 2, gr * (0.08 + rnd() * 1.2)), s: gr * (0.01 + rnd() * 0.008), f: rnd() });
    var rumpf = new T.BoxGeometry(1, 0.3, 0.4); rumpf.translate(0, 0.15, 0);
    var segel = new T.ConeGeometry(0.35, 1.2, 3); segel.translate(0, 0.9, 0);
    inst(rumpf, new T.MeshLambertMaterial({ color: 0xffffff }), boote, function (o, n, p, s, e) { p.set(o.p.x, 0, o.p.z); s.set(o.s, o.s, o.s); e.set(0, o.f * 6, 0); return [0xc0392b, 0x2e86de, 0xf5f5f5][Math.floor(o.f * 3)]; });
    inst(segel, new T.MeshLambertMaterial({ color: 0xffffff }), boote, function (o, n, p, s, e) { p.set(o.p.x, 0, o.p.z); s.set(o.s, o.s, o.s * 0.3); e.set(0, o.f * 6, 0); return null; });
  } else if (fm === 'all') {
    // 🪐 Krater-Hügel + große Planeten am Himmel (leuchten durch den Dunst)
    var krater = [];
    for (b = 0; b < 70; b++) krater.push({ p: aufHang(rnd() * PI * 2, gr * (0.05 + rnd() * 1.5)), r: gr * (0.02 + rnd() * 0.05) });
    var kg = new T.TorusGeometry(1, 0.22, 6, 18); kg.rotateX(PI / 2);
    inst(kg, new T.MeshLambertMaterial({ color: 0x8f8ca0 }), krater, function (o, n, p, s, e) { p.set(o.p.x, o.p.y, o.p.z); s.set(o.r, o.r * 0.6, o.r); e.copy(eins); return null; });
    [[0.0, 0.32, 0.9, 0.55, 0xd98b5f, true], [2.2, 0.22, 0.45, 0.4, 0x7fb3e0, false], [4.1, 0.15, 0.25, 0.5, 0xe8d28a, false]].forEach(function (pl) {
      var r = gr * pl[2], d = gr * 4.2, a = pl[0];
      var kug = new T.Mesh(new T.SphereGeometry(r, 32, 20), new T.MeshBasicMaterial({ color: pl[4], fog: false }));
      kug.position.set(Math.cos(a) * d, gr * 1.2 + d * pl[1] * 0.8, Math.sin(a) * d - gr); g.add(kug);
      if (pl[5]) { var rg = new T.Mesh(new T.RingGeometry(r * 1.3, r * 1.9, 48), new T.MeshBasicMaterial({ color: 0xf3d7a8, fog: false, side: T.DoubleSide, transparent: true, opacity: 0.75 })); rg.position.copy(kug.position); rg.rotation.x = -PI / 2 + 0.45; rg.rotation.y = 0.3; g.add(rg); }
    });
  } else if (fm === 'zimmer') {
    // 🛋️ Das Zimmer: Wände mit Tapete, Fußleiste, Fenster mit Himmel, große Möbel
    var wa = aw * 0.75 + 10, wt = at * 0.75 + 10, wh = gr * 0.9;
    var tcv = document.createElement('canvas'); tcv.width = 64; tcv.height = 64; var tx = tcv.getContext('2d', { willReadFrequently: true });
    tx.fillStyle = '#f6e7cf'; tx.fillRect(0, 0, 64, 64); tx.fillStyle = '#efd3ad'; tx.fillRect(0, 0, 14, 64); tx.fillStyle = '#f9c9a8'; for (var tp = 0; tp < 4; tp++) { tx.beginPath(); tx.arc(39, 8 + tp * 16, 3, 0, PI * 2); tx.fill(); }
    var ttex = new T.CanvasTexture(tcv); ttex.colorSpace = T.SRGBColorSpace; ttex.wrapS = ttex.wrapT = T.RepeatWrapping; ttex.repeat.set(gr / 18, wh / 36);
    var wm = new T.MeshLambertMaterial({ map: ttex });
    [[0, -wt, 0, wa * 2], [0, wt, PI, wa * 2], [-wa, 0, PI / 2, wt * 2], [wa, 0, -PI / 2, wt * 2]].forEach(function (s4) {
      var wand = new T.Mesh(new T.PlaneGeometry(s4[3], wh), wm); wand.position.set(s4[0], wh / 2 - 0.05, s4[1]); wand.rotation.y = s4[2]; g.add(wand);
      var leiste = new T.Mesh(new T.BoxGeometry(s4[3], wh * 0.04, gr * 0.01), new T.MeshLambertMaterial({ color: 0xffffff })); leiste.position.set(s4[0], wh * 0.02, s4[1]); leiste.rotation.y = s4[2]; g.add(leiste);
    });
    var fen = new T.Mesh(new T.PlaneGeometry(gr * 0.5, wh * 0.4), new T.MeshBasicMaterial({ color: nacht ? 0x2b3a6a : 0xbfe6ff, fog: false }));
    fen.position.set(-wa * 0.2, wh * 0.58, -wt + 0.3); g.add(fen);
    var rah = new T.Mesh(new T.BoxGeometry(gr * 0.52, wh * 0.42, 0.2), new T.MeshLambertMaterial({ color: 0xffffff })); rah.position.set(-wa * 0.2, wh * 0.58, -wt + 0.1); g.add(rah);
    fen.position.z += 0.05;
    var moebel = [[wa * 0.55, -wt + gr * 0.12, gr * 0.42, gr * 0.22, gr * 0.2, 0x6f8fc7], [-wa + gr * 0.1, wt * 0.3, gr * 0.16, gr * 0.5, gr * 0.36, 0xb07a4a], [wa - gr * 0.1, wt * 0.45, gr * 0.16, gr * 0.3, gr * 0.12, 0xe7a5a0]];
    moebel.forEach(function (m) { var mm = new T.Mesh(new T.BoxGeometry(m[2], m[4], m[3]), new T.MeshLambertMaterial({ color: m[5] })); mm.position.set(m[0], m[4] / 2, m[1]); g.add(mm); });
  }
  void eins;
  return g;
};

/* ============================ 🚧 Zaun am Rand + 💥 Durchbruch ============================ */
var ZAUN = {
  gruen: { pfosten: 0x8d5a34, latten: [0xa8703f, 0xa8703f] }, schnee: { pfosten: 0x7b5236, latten: [0xffffff, 0x9a6a44] },
  stadt: { pfosten: 0x9aa3ad, latten: [0xe8452c, 0xffffff] }, meer: { pfosten: 0x9a7246, latten: [0xe9d6a8, 0xe9d6a8] },
  all: { pfosten: 0x6fe8ff, latten: [0x7cf0ff, 0x7cf0ff], leuchten: true }, zimmer: { pfosten: null, latten: [0xffd34a, 0x5fb8ff], bunt: [0xff6b6b, 0xffd34a, 0x5fd28a, 0x5fb8ff, 0xb07cff] },
  suess: { pfosten: null, latten: [0xff9ac9, 0xffffff], bunt: [0xff4f6d, 0xffffff] }
};
function zaunBauen(T, B, T2, fm, gross) {
  var Z = ZAUN[fm] || ZAUN.gruen, h = Math.max(1.1, Math.min(gross ? 1e9 : 3.6, B * 0.012)), sp = h * 1.5, dick = h * 0.13;
  var gruppe = new T.Group(), seiten = [];
  var pg = new T.BoxGeometry(dick, h, dick); pg.translate(0, h / 2, 0);
  [[0, -T2 / 2, PI, B], [0, T2 / 2, 0, B], [B / 2, 0, PI / 2, T2], [-B / 2, 0, -PI / 2, T2]].forEach(function (s) {
    var sg = new T.Group(); sg.rotation.order = 'YXZ'; sg.position.set(s[0], 0, s[1]); sg.rotation.y = s[2];
    var n = Math.max(2, Math.round(s[3] / sp)), pm = new T.InstancedMesh(pg, new T.MeshLambertMaterial({ color: 0xffffff, emissive: Z.leuchten ? 0x2fbfd8 : 0x000000 }), n + 1);
    var M4 = new T.Matrix4(), cc = new T.Color();
    for (var i = 0; i <= n; i++) { M4.makeTranslation(-s[3] / 2 + i * s[3] / n, 0, 0); pm.setMatrixAt(i, M4); pm.setColorAt(i, cc.set(Z.bunt ? Z.bunt[i % Z.bunt.length] : Z.pfosten)); }
    pm.castShadow = false; sg.add(pm);
    [0.38, 0.78].forEach(function (y, k) {
      var lm = new T.Mesh(new T.BoxGeometry(s[3], h * 0.11, dick * 0.55), Z.leuchten ? new T.MeshBasicMaterial({ color: Z.latten[k], transparent: true, opacity: 0.55 }) : new T.MeshLambertMaterial({ color: Z.latten[k] }));
      lm.position.set(0, h * y, 0); sg.add(lm);
    });
    gruppe.add(sg); seiten.push(sg);
  });
  return { gruppe: gruppe, seiten: seiten, h: h };
}

/* Spiel-Logik des Durchbruchs (wird von L.Runde angelegt, wenn die Welt einen Ring hat) */
L.RingLogik = function (api) {
  var M = api.M, welt = api.welt, nr = api.nr || 1, ring = api.ring || welt.ring, K = api.K, T = window.THREE, sim = !!api.cfg.sim;
  var B = ring.innen[0], T2 = ring.innen[1], Bo = ring.groesse[0], To = ring.groesse[1], bonus = api.bonusZeit || 25;
  var fm = familie(api.zaunThema || welt.thema, welt.stimmung);
  var zaun = sim ? null : zaunBauen(T, B, T2, fm, nr > 1);
  if (zaun) M.szene.add(zaun.gruppe);
  var ringObj = M.objekte.filter(function (o) { return o.daten && o.daten.ring === nr; });
  var riese = ringObj.filter(function (o) { return o.daten.riese; })[0] || null;
  var gesamt = ringObj.reduce(function (a, o) { return a + o.flaeche; }, 0) || 1, gegessen = 0, marke = 0;
  var phase = 'zu', t = 0, ausloeserT = null, riesenWeg = false, kamT = 0, chip = null, chipT = 0;
  var R = { durch: false, nr: nr, info: ring };
  function bereitJetzt() { return api.ausloeser ? api.ausloeser() : (api.bossWeg() || api.pz() >= 0.9); }

  function los() {
    phase = 'wackeln'; t = 0; R.durch = true;
    ringObj.forEach(function (o) { if (o.zustand === 0 && o.skript) { o.skript = false; M._indexRein(o); } });   // jetzt darf man sie fressen
    if (sim) return;
    K.grollen && K.grollen(); K.vibriere && K.vibriere([40, 60, 40, 60, 90]);
    M.ruetteln = Math.max(M.ruetteln || 0, api.du.loch.rSicht * 0.15);
  }
  function aufgemacht() {
    phase = 'offen'; api.mehrZeit(bonus); api.taler(10);
    if (!sim) {
      K.fanfare && K.fanfare(); if (L.konfetti) L.konfetti(api.W, 45);
      var sch = L.h('div', { class: 'ln-wuerze-schild ln-durch-schild' }, L.h('span', { class: 'ln-ws-sym', text: '💥' }),
        L.h('span', {}, L.h('small', { text: '⏱ +' + bonus + ' segundos · +10 🪙' }), L.h('b', { text: nr > 1 ? '¡Cerca rota n.º ' + nr + '!' : '¡Cerca rota!' }),
          L.h('em', { text: 'Detrás: ' + ring.symbol + ' ' + ring.name + ' – ¡todo es ' + (ring.f >= 2.5 ? 'enorme' : 'mucho más grande') + '!' + (riese ? ' En algún lugar te espera un 👑 megagigante.' : '') })));
      api.ui.appendChild(sch);
      setTimeout(function () { sch.classList.add('ln-weg'); setTimeout(function () { sch.remove(); }, 420); }, 3800);
      chip = L.h('div', { class: 'ln-ring-chip' + (api.ui.querySelector('.ln-wuerze-chip') ? ' ln-tiefer' : ''), text: '💥 ' + ring.symbol + ' 0 %' });
      api.ui.appendChild(chip);
    }
    if (api.offen) api.offen(R);        // 🏙️ Endlos-Stadt: gleich den nächsten Ring dahinter bauen
  }
  R.schritt = function (dt) {
    t += dt;
    if (phase === 'zu') {
      if (ausloeserT == null && bereitJetzt()) ausloeserT = api.laufzeit() + (sim ? 0 : 1.6);   // nach der Riesen-Fanfare
      if (ausloeserT != null && api.laufzeit() >= ausloeserT) los();
      return;
    }
    if (phase === 'wackeln') {
      if (zaun) zaun.seiten.forEach(function (s, i) { s.rotation.x = Math.sin(t * 22 + i) * 0.06 * Math.min(1, t * 2); });
      if (t >= (sim ? 0 : 1.1)) {
        phase = 'kippen'; t = 0;
        if (!sim) {
          K.rumms && K.rumms(1); K.knirsch && K.knirsch();
          for (var i = 0; i < 16; i++) { var a = i / 16 * PI * 2, cs = Math.cos(a), sn = Math.sin(a), d = Math.min(B / 2 / Math.max(1e-3, Math.abs(cs)), T2 / 2 / Math.max(1e-3, Math.abs(sn))); M.funken(cs * d, sn * d, Math.max(2, B * 0.02), 6, 'staub'); }
        }
      }
      return;
    }
    if (phase === 'kippen') {
      var k = Math.min(1, t / (sim ? 0.01 : 0.7)), e = k * k;
      if (zaun) zaun.seiten.forEach(function (s) { s.rotation.x = PI / 2 * e; s.position.y = -zaun.h * 0.2 * e; });
      var w = Math.min(1, t / (sim ? 0.01 : 1.3)), ws = w * w * (3 - 2 * w);
      api.grenze(B + (Bo - B) * ws, T2 + (To - T2) * ws);
      if (w >= 1) {
        api.grenze(Bo, To);
        if (zaun) { M.szene.remove(zaun.gruppe); zaun.gruppe.traverse(function (m) { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); }); zaun = null; }
        aufgemacht();
      }
      return;
    }
    // offen: Anzeige
    if (chip) { chipT -= dt; if (chipT <= 0) { chipT = 0.4; chip.textContent = '💥 ' + ring.symbol + ' ' + Math.floor(R.proz() * 100) + ' %'; } }
  };
  /* Kamera: beim Durchbruch kurz hoch – man sieht die ganze neue Welt */
  R.kamera = function (dt) {
    if (sim || (phase !== 'wackeln' && phase !== 'kippen' && !(phase === 'offen' && kamT < 1.6))) return false;
    if (phase === 'offen') kamT += dt;
    var lo = api.du.loch, hoch = Math.max(Bo, To) * 0.62;
    M.kameraFilm(lo.x * 0.4, hoch, lo.z * 0.4 + hoch * 0.62, lo.x * 0.25, 0, lo.z * 0.25 - To * 0.05, dt, phase === 'wackeln' ? 1.6 : 1.2);
    return true;
  };
  R.gefressen = function (o) {
    if (!o.daten || !o.daten.ring) return;
    gegessen += o.flaeche;
    var p = R.proz(), m = Math.floor(p * 4 + 1e-6);
    while (marke < m && marke < 4) {
      marke++; api.taler(5);
      if (!sim) api.meldung('💥 ' + ring.name + ' ' + (marke * 25) + ' %', '+5 monedas', '#ff9a5c');
    }
    if (o.daten.riese && !riesenWeg) {
      riesenWeg = true; api.taler(15);
      if (api.endlos) api.mehrZeit(15);
      if (!sim) {
        K.fanfare && K.fanfare(); K.vibriere && K.vibriere([60, 40, 120]);
        L.feuerwerk(api.W, { raketen: 8, dauer: 2.6 }); L.konfetti(api.W, 60); if (L.ballons) L.ballons(api.W, 10);
        api.meldung('👑 ¡Megagigante devorado!', api.endlos ? '+15 monedas · ⏱ +15 segundos' : '+15 monedas: ¡increíble!', '#ffd54a');
        M.ruetteln = api.du.loch.rSicht * 0.3;
      }
    }
  };
  R.proz = function () { return Math.min(1, gegessen / gesamt); };
  R.rieseWeg = function () { return riesenWeg; };
  R.phase = function () { return phase; };
  /* Wie weit bis zu diesem Durchbruch? (Balken in der Endlos-Stadt) */
  R.bereit = function () { return phase !== 'zu' ? 1 : api.bereitAnteil ? api.bereitAnteil() : 0; };
  /* Soll die Runde trotz „alles verputzt“ weitergehen? (vor dem Durchbruch: Durchbruch auslösen) */
  R.haeltOffen = function () {
    if (phase === 'zu') { if (ausloeserT == null) ausloeserT = api.laufzeit(); return true; }
    if (phase !== 'offen') return true;
    return R.proz() < 0.92;
  };
  R.ziel = function () {    // Autopilot: nach dem Durchbruch gern zum Mega-Riesen, wenn er passt
    if (!riese || riesenWeg || phase !== 'offen' || riese.zustand === 4) return null;
    return api.du.loch.rSicht * 2 * 0.97 > riese.minBreite ? riese : null;
  };
  R.ergebnis = function () { return { durch: R.durch, proz: R.proz(), name: ring.name, symbol: ring.symbol, riese: riesenWeg, f: ring.f }; };
  R.chipWeg = function () { if (chip) { chip.remove(); chip = null; } };
  R.weg = function () {
    if (zaun) { M.szene.remove(zaun.gruppe); zaun.gruppe.traverse(function (m) { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); }); zaun = null; }
    R.chipWeg();
  };
  R._test = { los: function () { if (phase === 'zu') ausloeserT = api.laufzeit(); }, phase: function () { return phase; }, ring: ring, anzahl: ringObj.length };
  return R;
};

/* Kette der Durchbrüche: normal genau einer, in der 🏙️ Endlos-Stadt kommt nach jedem Durchbruch der nächste Zaun */
L.RingKette = function (api) {
  var cfg = api.cfg, endlos = !!cfg.endlosRinge, M = api.M, ringe = [], akt = null;
  // Wann kippt der Zaun? Normal: Riese geschluckt oder 90 % verputzt.
  // Endlos-Stadt: schneller – sobald der Riese innen PASST (oder 40 % verputzt), danach 45 % vom Ring davor oder dessen Mega-Riese
  var innenAb = endlos ? 0.4 : 0.9, ringAb = 0.35;
  function innenBereit() { return api.bossWeg() || api.pz() >= innenAb || (endlos && api.fort && api.fort() >= 1); }
  function neu(nr, ring, vorher, zaunThema) {
    var r = L.RingLogik(Object.assign({}, api, { nr: nr, ring: ring, zaunThema: zaunThema, endlos: endlos, bonusZeit: endlos ? 45 : 25, offen: endlos ? geoeffnet : null,
      ausloeser: vorher ? function () { return vorher.proz() >= ringAb || vorher.rieseWeg(); } : innenBereit,
      bereitAnteil: vorher ? function () { return vorher.rieseWeg() ? 1 : Math.min(1, vorher.proz() / ringAb); } : function () { return innenBereit() ? 1 : Math.min(0.99, Math.max(api.fort ? api.fort() * 0.95 : 0, api.pz() / innenAb)); } }));
    ringe.push(r); akt = r; return r;
  }
  var aufgaben = [];       // der nächste Ring wird in kleinen Happen über mehrere Bilder gebaut (kein Ruckler am Handy)
  function geoeffnet(r) {
    ringe.forEach(function (x) { if (x !== r) x.chipWeg(); });       // nur das Schildchen des jetzigen Rings zeigen
    var nr = ringe.length + 1, alt = r.info, bau = null;
    var schritte = [
      function () { bau = ringErzeugen({ B: alt.groesse[0], T2: alt.groesse[1], wIn: alt.rieseBreite, thema: L.ringThema(cfg, nr), seed: (cfg.seed || 1) * 3 + 101 + nr * 977, stimmung: cfg.stimmung, nr: nr, grenzeF: 2.1 }); },
      function () { M.nachladen(bau.objekte, true); },
      function () { M.ringDazu(bau.ring, alt.groesse[0], alt.groesse[1]); },
      function () {
        // weit drinnen Liegengebliebenes, das für das große Loch nur noch Krümel ist, still wegräumen (schont das Handy)
        var rr = api.du.loch.rSicht;
        M.ausraeumen(function (o) { var rn = o.daten && o.daten.ring; return !o.boss && rn !== r.nr && rn !== nr && o.kugelR < rr * 0.08; });
        neu(nr, bau.ring, r, alt.thema);
      }];
    if (cfg.sim) schritte.forEach(function (f) { f(); }); else aufgaben = aufgaben.concat(schritte);
  }
  neu(1, api.welt.ring, null, null);
  var K = {
    schritt: function (dt) { if (aufgaben.length) aufgaben.shift()(); for (var i = 0; i < ringe.length; i++) ringe[i].schritt(dt); },
    kamera: function (dt) { for (var i = 0; i < ringe.length; i++) if (ringe[i].kamera(dt)) return true; return false; },
    gefressen: function (o) { if (!o.daten || !o.daten.ring) return; var r = ringe[o.daten.ring - 1]; if (r) r.gefressen(o); },
    haeltOffen: function () { return endlos ? true : ringe[0].haeltOffen(); },
    ziel: function () { for (var i = ringe.length - 1; i >= 0; i--) { var z = ringe[i].ziel(); if (z) return z; } return null; },
    balken: function () { return akt.bereit(); },
    durchbrueche: function () { return ringe.filter(function (r) { return r.durch && r.phase() === 'offen'; }).length; },
    ergebnis: function () {
      var offen = ringe.filter(function (r) { return r.phase() === 'offen'; }), letzt = offen[offen.length - 1] || ringe[0];
      var e = letzt.ergebnis();
      e.durch = ringe[0].durch; e.ringe = offen.length; e.riesen = ringe.filter(function (r) { return r.rieseWeg(); }).length;
      e.riese = e.riesen > 0; e.endlos = endlos;
      return e;
    },
    weg: function () { ringe.forEach(function (r) { r.weg(); }); }
  };
  K._test = { los: function () { akt._test.los(); }, phase: function () { return akt._test.phase(); }, ring: ringe[0].info, anzahl: ringe[0]._test.anzahl, akt: function () { return akt; }, ringe: ringe };
  return K;
};
})();
/* 🕳️ Loch Nimmersatt – Teil 10d: 🧭 Loch-Abenteuer – Spielarten
   Ab Level 7 ist jedes 3. Level eine Weggabelung: man sucht sich eine von zwei Spielarten aus.
   Jede Spielart ist in EINEM Satz erklärt:
   🏁 Wettlauf     – 3 Computer-Löcher fressen mit, wer am Ende am größten ist, gewinnt.
   🧹 Aufräumer    – Mach die Welt sauber – aber es regnet immer wieder Nachschub.
   🎯 Sammel-Jagd  – Nur eine Sorte zählt – friss so viel davon, wie du kannst.
   🏃 Riesen-Jagd  – Der Riese hüpft weg, bis er in dein Loch passt – dann schnapp ihn dir.
   Dazu ⚙️ Spielstufe „Entspannt“, „Normal“, „Profi“ (mehr/weniger Zeit, schwächere/stärkere Computer-Löcher). */
(function () {
'use strict';
var L = window.LochTeile, PI = Math.PI;

L.SPIELARTEN = {
  wettlauf: { sym: '🏁', name: 'Carrera', text: '3 agujeros rivales comen contigo: ¡gana el más grande al final!',
    regeln: ['3.er puesto', '2.º puesto', '1.er puesto: ¡victoria!'], farbe: 'ln-sa-wettlauf' },
  aufraeumer: { sym: '🧹', name: 'Limpieza total', text: 'Deja el mundo reluciente: ¡llueven bocados extra del cielo!',
    regeln: ['medio limpio', '¾ limpio', 'reluciente'], farbe: 'ln-sa-aufraeumer' },
  sammeln: { sym: '🎯', name: 'Recolecta', text: 'Solo cuenta un tipo de cosa: ¡atrápalas antes de que se acabe el tiempo!',
    regeln: ['40 %', '65 %', 'casi todas'], farbe: 'ln-sa-sammeln' },
  riesenjagd: { sym: '🏃', name: 'Caza del gigante', text: 'El gigante se escapa dos veces de un salto: ¡persíguelo y atrápalo!',
    regeln: ['primera marca', 'segunda marca', 'gigante atrapado'], farbe: 'ln-sa-riesenjagd' }
};
var PAARE = [['wettlauf', 'aufraeumer'], ['sammeln', 'riesenjagd'], ['wettlauf', 'sammeln'], ['aufraeumer', 'riesenjagd'], ['wettlauf', 'riesenjagd'], ['aufraeumer', 'sammeln']];
L.SPIELART_AB = 7;
/* Welche Level sind Weggabelungen? 7, 11, 13 (dazwischen lernt man die Würzen kennen), ab 16 jedes dritte */
function gabelNr(n) { if (n === 7) return 0; if (n === 11) return 1; if (n === 13) return 2; if (n >= 16 && (n - 16) % 3 === 0) return 3 + (n - 16) / 3; return -1; }
/* Welche zwei Spielarten stehen an Level n zur Wahl? (sonst null) */
L.spielartenFuer = function (n) { var k = gabelNr(n); return k < 0 ? null : PAARE[k % PAARE.length]; };
var AUF = [0.5, 0.75, 0.92], SAMMEL = [0.4, 0.65, 0.9];

/* ⚙️ Spielstufe: wirkt auf Zeit und Computer-Löcher (gilt für alle Level) */
L.STUFEN = {
  entspannt: { sym: '🐢', name: 'Relajado', text: 'Más tiempo, rivales tranquilos', zeitF: 1.3, bot: -0.12 },
  normal: { sym: '🙂', name: 'Normal', text: 'Tal como está pensado', zeitF: 1, bot: 0 },
  profi: { sym: '🔥', name: 'Experto', text: 'Menos tiempo, rivales veloces', zeitF: 0.85, bot: 0.15 }
};
L.stufeVon = function (D) { return L.STUFEN[(D && D.set && D.set.stufe) || 'normal'] || L.STUFEN.normal; };

/* Die Spielart während einer Runde (von L.Runde angelegt) */
L.SpielartLogik = function (api) {
  var cfg = api.cfg, art = cfg.spielart, M = api.M, sim = !!cfg.sim, A = { art: art, def: L.SPIELARTEN[art] };
  var sterneAlt = 0;
  function stern(n, text) {
    if (n <= sterneAlt) return;
    sterneAlt = n;
    if (!sim) { api.K.sternPling(n - 1); if (n >= 2) api.K.trara(n === 3); api.meldung('⭐'.repeat(n), text, '#ffd54a'); L.feuerwerk(api.W, { raketen: n + 1, dauer: 0.9 }); }
  }

  if (art === 'aufraeumer') {
    /* 🧹 Prozent der Welt, die sauber ist (vom Himmel regnen Extra-Happen – die helfen beim Wachsen) */
    function sauber() { return Math.min(1, api.gegessen() / M.gesamtFlaeche); }
    A.regen = true;
    A.marken = [AUF[0] / AUF[2], AUF[1] / AUF[2]];
    A.balken = function () { return Math.min(1, sauber() / AUF[2]); };
    A.sterne = function () { var p = sauber(); return (p >= AUF[0] ? 1 : 0) + (p >= AUF[1] ? 1 : 0) + (p >= AUF[2] ? 1 : 0); };
    A.info = function () { return '🧹 ' + Math.floor(sauber() * 100) + ' % limpio'; };
    A.gefressen = function () { stern(A.sterne(), A.sterne() === 3 ? '¡Reluciente!' : '¡Estrella conseguida!'); };
    A.ergebnis = function () { return { art: art, wert: Math.floor(sauber() * 100) + ' % limpio' }; };
  } else if (art === 'sammeln') {
    /* 🎯 die häufigste „schöne“ Sorte der Welt wird gesucht */
    var zahl = {};
    M.objekte.forEach(function (o) { if (o.zustand !== 0 || o.boss || o.extra || o.zusatz || o.skript) return; var s = L.sorteVon(o.typ.key); if (s !== 'sonst' && s !== 'strasse') zahl[s] = (zahl[s] || 0) + 1; });
    var reihe = Object.keys(zahl).sort(function (a, b) { return zahl[b] - zahl[a]; });
    var sorte = (reihe[1] && zahl[reihe[1]] >= 25 ? reihe[1] : reihe[0]) || 'obst', N = zahl[sorte] || 30;   // nicht die Haupt-Sorte (die frisst man eh) – die zweithäufigste
    var so = L.SORTEN[sorte] || { sym: '⭐', name: 'Cosas' }, ziel = SAMMEL.map(function (f) { return Math.max(5, Math.round(N * f)); }), n = 0;
    A.sorte = sorte; A.sortenSym = so.sym; A.sortenName = so.name;
    A.marken = [ziel[0] / ziel[2], ziel[1] / ziel[2]];
    A.balken = function () { return Math.min(1, n / ziel[2]); };
    A.sterne = function () { return (n >= ziel[0] ? 1 : 0) + (n >= ziel[1] ? 1 : 0) + (n >= ziel[2] ? 1 : 0); };
    A.info = function () { return so.sym + ' ' + n + ' / ' + ziel[2]; };
    A.vorliebe = function (o) { return L.sorteVon(o.typ.key) === sorte ? 4 : 1; };
    A.gefressen = function (o) {
      if (L.sorteVon(o.typ.key) !== sorte) return;
      n++;
      if (!sim && n % 5 === 0 && api.plus) api.plus(o.x, Math.max(0, o.y) + 0.8, o.z, so.sym + ' ' + n, true);
      stern(A.sterne(), A.sterne() === 3 ? '¡Rey de la recolecta!' : '¡Estrella conseguida!');
    };
    A.start = function () { return [so.sym + ' Recolecta: ' + so.name, 'Solo cuenta: ' + so.name + ' – ¡atrapa ' + ziel[2] + ' para 3 estrellas!']; };
    A.chip = function () { return '🎯 solo ' + so.sym + ' ' + so.name; };
    A.ergebnis = function () { return { art: art, wert: so.sym + ' ' + n + ' ' + so.name }; };
  } else if (art === 'riesenjagd') {
    /* 🏃 der Riese hüpft weg, solange er noch nicht ins Loch passt */
    var boss = api.boss, pause = 2, hopser = 0;
    function frei(x, z, rr) {
      var w = M.welt.groesse;
      if (Math.abs(x) > w[0] / 2 - rr - 2 || Math.abs(z) > w[1] / 2 - rr - 2) return false;
      if (api.welt.sperr && api.welt.sperr.some(function (q) { return x > q[0] - rr && x < q[1] + rr && z > q[2] - rr && z < q[3] + rr; })) return false;
      var ok = true, gross = Math.max(1.5, boss.groesse * 0.25);
      M.suche(x, z, rr + 10, function (o) { if (ok && o !== boss && o.zustand !== 4 && !o.extra && o.groesse >= gross && Math.hypot(o.x - x, o.z - z) < rr + o.rad * 0.6) ok = false; });
      return ok;
    }
    function hopp() {
      var lo = api.du.loch, w = M.welt.groesse, rr = boss.rad * 0.9, best = null;
      for (var v = 0; v < 70 && !best; v++) {
        var a = api.rnd() * PI * 2, d = Math.max(w[0], w[1]) * (0.25 + api.rnd() * 0.3), x = lo.x + Math.cos(a) * d, z = lo.z + Math.sin(a) * d;
        if (frei(x, z, rr)) best = { x: x, z: z };
      }
      if (!best) { pause = 3; return; }
      var ax = boss.x, az = boss.z;
      M._indexRaus(boss); boss.x = best.x; boss.z = best.z; M._indexRein(boss); M._zeichne(boss);
      if (boss._q0) boss._q0 = null;
      // was genau darunter läge, wird an den Rand geschubst (nichts verschwindet – sonst fehlten Aufgaben-Ziele und Prozente)
      var weg = []; M.suche(best.x, best.z, rr + 6, function (o) { if (o !== boss && o.zustand === 0 && !o.extra && o.groesse < boss.groesse * 0.25 && Math.hypot(o.x - best.x, o.z - best.z) < rr) weg.push(o); });
      weg.forEach(function (o) {
        var dx = o.x - best.x, dz = o.z - best.z, d = Math.hypot(dx, dz) || 1, ziel = rr + (o.rad || 0.5) + 0.3;
        if (d < 0.01) { dx = Math.cos(hopser * 2.4 + o.x); dz = Math.sin(hopser * 2.4 + o.x); d = 1; }
        M._indexRaus(o);
        o.x = Math.max(-w[0] / 2 + 1, Math.min(w[0] / 2 - 1, best.x + dx / d * ziel));
        o.z = Math.max(-w[1] / 2 + 1, Math.min(w[1] / 2 - 1, best.z + dz / d * ziel));
        M._indexRein(o); M._zeichne(o);
      });
      hopser++; pause = 2.5;
      if (!sim) {
        M.funken(ax, az, Math.max(2, boss.rad), 16, 'staub'); M.funken(best.x, best.z, Math.max(2, boss.rad), 16, 'staub'); M.funken(best.x, best.z, Math.max(2, boss.rad * 0.6), 20);
        api.K.extra && api.K.extra();
        api.meldung('🏃 ¡Uy, ' + (boss.typ.boss || 'el gigante') + ' se escapó de un salto!', hopser < HOPS ? 'Saltará ' + (HOPS - hopser) + '× más – ¡sigue la flecha amarilla!' : 'Ahora se queda quieto: ¡atrápalo!', '#ffd54a');
      }
    }
    var HOPS = 2;
    A.schritt = function (dt) {
      if (!boss || boss.zustand !== 0 || api.bossWeg() || hopser >= HOPS) return;
      pause -= dt; if (pause > 0) return;
      var lo = api.du.loch, r = lo.rSicht;
      if (r * 2 * 0.97 <= boss.minBreite) return;                         // passt noch nicht → er bleibt einfach stehen
      var d = Math.hypot(boss.x - lo.x, boss.z - lo.z) - boss.rad;          // kurz bevor er ins Wackeln kommt, hüpft er davon
      if (d < r + Math.max(0.6 * r, 0.8) + 2.5) hopp();
    };
    A.start = function () { return ['🏃 Caza del gigante: ' + (boss && boss.typ.boss || 'el gigante'), 'Crece lo suficiente y se escapará dos veces de un salto. ¡Persíguelo!']; };
    A.ergebnis = function () { return { art: art, hops: hopser, wert: api.bossWeg() ? '¡atrapado!' : hopser + '× se escapó' }; };
  } else if (art === 'wettlauf') {
    A.wettlauf = true;
    A.sterne = function () { var p = api.platz(); return Math.max(0, 4 - p); };
    A.ergebnis = function () { return { art: art, wert: L.platzText(api.platz()) }; };   // „2. Platz“ / „2nd place“ / „2.º puesto“
  }
  A.schritt = A.schritt || function () {};
  A.gefressen = A.gefressen || function () {};
  return A;
};
})();
/* 🕳️ Loch Nimmersatt – Teil 9e: ⬆️ Ausbau ohne Ende – wie bei Idle-Spielen (Wunsch 17.12.2026: „viel viel weiter ausbaubar, mit aa ab“).
   - Jede Verbesserung hat unendlich viele Stufen. Die Preise wachsen, die Wirkung im Spiel wächst immer weiter,
     aber immer sanfter (bis zu einer Obergrenze) – so wird das Spiel nie kaputt.
   - 💰 Taler-Bonus, 🏁 Meilensteine (Stufe 10, 25, 50, 75, 100 …) und spätere Level machen die Taler immer mehr:
     große Zahlen wie bei Idle-Spielen – 12,3K · 4,56M · 7,8B · 1,2T · 3aa · 5ab …
   - Kaufen ×1 / ×10 / ×100 / MAX, 💡 Bester Kauf, ↩ Rückgängig.
   - 🐷 Spardose: sammelt Taler, während man nicht spielt (bis 8 Stunden), auf der Startseite antippen = abholen.
   Die ersten 5 Stufen wirken genau wie früher – alte Spielstände bleiben gleich stark. */
(function () {
'use strict';
var L = window.LochTeile, h = L.h;

/* ---------- große Zahlen kurz: 9.999 · 12,3K · 4,56M · 7,8B · 1,2T · 3aa · 5ab … ---------- */
var ENDUNG = ['', 'K', 'M', 'B', 'T'];
function endung(i) {
  if (i < ENDUNG.length) return ENDUNG[i];
  var j = i - ENDUNG.length;
  return String.fromCharCode(97 + Math.floor(j / 26) % 26) + String.fromCharCode(97 + j % 26);
}
function sprache() { return String(document.documentElement.lang || 'de').slice(0, 2); }
function dezimal(w, stellen) { return w.toLocaleString(sprache(), { minimumFractionDigits: 0, maximumFractionDigits: stellen }); }
L.kurz = function (n) {
  n = +n || 0;
  if (!isFinite(n)) return '∞';
  if (Math.abs(n) < 10000) return L.zahl(n);
  var i = Math.floor(Math.log10(Math.abs(n)) / 3), w = n / Math.pow(1000, i);
  if (w >= 999.995) { i++; w /= 1000; }
  // abrunden: man soll nie mehr angezeigt bekommen, als man hat
  var t = w >= 100 ? Math.floor(w) : w >= 10 ? Math.floor(w * 10) / 10 : Math.floor(w * 100) / 100;
  return dezimal(t, 2) + endung(i);
};

/* ---------- die Verbesserungen ---------- */
var AUSBAU = [
  { id: 'start', sym: '🕳️', name: 'Empieza más grande', text: 'Tu agujero empieza más grande.', basis: 40, wachs: 1.2, v5: 0.40, extra: 0.25, art: 'proz', farbe: ['#b3a6ff', '#6a52e6', '#33228a'] },
  { id: 'zeit', sym: '⏱️', name: 'Más tiempo', text: 'Más segundos en cada nivel.', basis: 40, wachs: 1.2, v5: 50, extra: 40, art: 'sek', farbe: ['#8fe9ff', '#1aa7e8', '#075985'] },
  { id: 'sog', sym: '🧲', name: 'Atracción más fuerte', text: 'Las cosas caen al agujero más fácilmente.', basis: 50, wachs: 1.2, v5: 0.75, extra: 0.75, art: 'proz', farbe: ['#ff9aa8', '#e8335a', '#8c0f2e'] },
  { id: 'tempo', sym: '💨', name: 'Más velocidad', text: 'Tu agujero se mueve más rápido.', basis: 50, wachs: 1.2, v5: 0.30, extra: 0.20, art: 'proz', farbe: ['#9af5c2', '#1fb25a', '#0b5c2a'] },
  { id: 'glueck', sym: '🍀', name: 'Más sorpresas', text: 'Estrellas, regalos y extras aparecen más a menudo.', basis: 30, wachs: 1.2, v5: 0.35, extra: 0.05, art: 'proz', farbe: ['#fff09a', '#e8b100', '#8a6200'] },
  { id: 'taler', sym: '💰', name: 'Bonus de monedas', text: 'Cada partida da más monedas, sin fin.', basis: 60, wachs: 1.25, art: 'mal', farbe: ['#ffd98a', '#f59e0b', '#92400e'] },
  { id: 'spar', sym: '🐷', name: 'Hucha', text: 'Junta monedas mientras no juegas (hasta 8 horas).', basis: 150, wachs: 1.3, art: 'spar', farbe: ['#ffc2e0', '#ec4899', '#8f1d57'] }
];
var NACH_ID = {}; AUSBAU.forEach(function (a) { NACH_ID[a.id] = a; });
L.AUSBAU = AUSBAU;
var TALER_JE = 1.05, LEVEL_JE = 1.04, MEILEN_JE = 1.08, SPAR_STD = 8, RUNDE = 80;   // 17.12. abends: „zu viel Taler“ → ~1,6 Käufe je Level statt ~5

function stufe(D, id) { return ((D.ausbau || {})[id]) || 0; }
/* Wirkung einer Stufe: bis Stufe 5 wie früher, danach wächst sie weiter – aber immer sanfter (nie über die Obergrenze) */
function wert(a, s) {
  if (a.art === 'mal') return Math.pow(TALER_JE, s);
  if (a.art === 'spar') return s;
  return s <= 5 ? a.v5 * s / 5 : a.v5 + a.extra * (1 - Math.pow(0.94, s - 5));
}
L.ausbauWert = function (D, id) { var a = NACH_ID[id]; return a ? wert(a, stufe(D, id)) : 0; };

/* 🏁 Meilensteine: jede Verbesserung bei Stufe 10, 25, 50, 75, 100, 150 … – jeder macht ALLE Taler ×1,12 */
var MEILEN = [10, 25, 50, 75, 100, 150, 200, 250, 300, 400, 500];
function meilenVon(s) { var n = 0; MEILEN.forEach(function (m) { if (s >= m) n++; }); if (s >= 600) n += Math.floor((s - 500) / 100); return n; }
function meilenNach(s) { for (var i = 0; i < MEILEN.length; i++) if (s < MEILEN[i]) return MEILEN[i]; return (Math.floor(s / 100) + 1) * 100; }
function meilenVor(s) { var v = 0; for (var i = 0; i < MEILEN.length; i++) if (s >= MEILEN[i]) v = MEILEN[i]; if (s >= 600) v = Math.floor(s / 100) * 100; return v; }
L.meilensteine = function (D) { var n = 0; AUSBAU.forEach(function (a) { n += meilenVon(stufe(D, a.id)); }); return n; };

/* So viel mal mehr Taler gibt es: spätere Level + Taler-Bonus + Meilensteine (für alle Belohnungen im Spiel) */
L.talerFaktor = function (D, level) {
  level = level || D.level || 1;
  return Math.pow(LEVEL_JE, Math.max(0, level - 1)) * wert(NACH_ID.taler, stufe(D, 'taler')) * Math.pow(MEILEN_JE, L.meilensteine(D));
};
L.talerMal = function (D, n, level) { return Math.round(n * L.talerFaktor(D, level)); };

/* ---------- 🐷 Spardose ---------- */
function sparRate(D, s) { s = s == null ? stufe(D, 'spar') : s; return s ? 0.1 * s * RUNDE * L.talerFaktor(D) : 0; }   // Taler pro Stunde
L.sparStand = function (D) {
  if (!stufe(D, 'spar')) return 0;
  var std = Math.min(SPAR_STD, Math.max(0, (Date.now() - (D.sparSeit || Date.now())) / 3600000));
  return Math.floor(std * sparRate(D));
};
L.sparVoll = function (D) { return !!stufe(D, 'spar') && Date.now() - (D.sparSeit || Date.now()) >= SPAR_STD * 3600000; };
L.sparLeeren = function (S) {
  var D = S.daten, n = L.sparStand(D);
  D.sparSeit = Date.now();
  if (n > 0) D.taler += n;
  S.speichere();
  return n;
};
/* der Knopf auf der Startseite (links oben, gegenüber vom Glücksrad) */
L.sparKnopf = function (S, P) {
  var D = S.daten;
  if (!stufe(D, 'spar')) return null;
  var n = L.sparStand(D), voll = L.sparVoll(D);
  var b = h('button', { class: 'ln-spar-knopf' + (n > 0 ? ' ln-hat' : '') + (voll ? ' ln-voll' : ''), type: 'button', title: 'Hucha: junta monedas mientras no juegas' },
    h('span', { class: 'ln-spar-sym', text: '🐷' }), h('b', { text: n > 0 ? '+' + L.kurz(n) : 'Hucha' }));
  b.addEventListener('click', function () {
    L.Klang.klick();
    var jetzt = L.sparStand(D);
    if (jetzt <= 0) { S.toast('🐷 La hucha se está llenando: +' + L.kurz(sparRate(D)) + ' monedas por hora. ¡Vuelve más tarde!'); return; }
    L.sparLeeren(S); L.Klang.muenze();
    S.toast('🐷 +' + L.kurz(jetzt) + ' monedas de la hucha!');
    P.start();
  });
  return b;
};

/* ---------- Kaufen ---------- */
function kosten(a, s, n) { return Math.ceil(a.basis * Math.pow(a.wachs, s) * (Math.pow(a.wachs, n) - 1) / (a.wachs - 1)); }
function leistbar(a, s, taler) {
  var p0 = a.basis * Math.pow(a.wachs, s);
  if (taler < Math.ceil(p0)) return 0;
  var n = Math.max(1, Math.floor(Math.log(taler * (a.wachs - 1) / p0 + 1) / Math.log(a.wachs)));
  while (n > 1 && kosten(a, s, n) > taler) n--;
  return kosten(a, s, n) <= taler ? n : 0;
}
L.ausbauMoeglich = function (D) { if (D.ausbauGesehen != null && D.stat && D.ausbauGesehen >= D.stat.spiele) return false; return AUSBAU.some(function (a) { return D.taler >= kosten(a, stufe(D, a.id), 1); }); };
/* 💡 Bester Kauf = der günstigste nächste Schritt fürs Spielen (🍀 und 🐷 nie – sonst wird die Karte voller Extras) */
function besterKauf(D) {
  var best = null, bp = Infinity;
  AUSBAU.forEach(function (a) { if (a.id === 'glueck' || a.id === 'spar') return; var p = kosten(a, stufe(D, a.id), 1); if (p < bp) { bp = p; best = a.id; } });
  return best;
}

/* Wirkung als Text */
function prozText(w) { return '+' + dezimal(Math.round(w * 1000) / 10, 1) + ' %'; }
function malText(w) { return '×' + (w < 10 ? dezimal(Math.floor(w * 100) / 100, 2) : w < 1000 ? dezimal(Math.floor(w * 10) / 10, 1) : L.kurz(w)); }
L.malText = malText;
function wirkung(D, a, s) {
  var w = wert(a, s);
  if (a.art === 'proz') return prozText(w);
  if (a.art === 'sek') return '+' + dezimal(Math.round(w * 10) / 10, 1) + ' s';
  if (a.art === 'mal') return malText(w) + ' monedas';
  return s ? '+' + L.kurz(sparRate(D, s)) + ' / h' : 'cerrada';
}

/* ---------- Aussehen (kommt nach dem Grund-Aussehen, damit es gewinnt) ---------- */
var F = 'font-family:var(--ls);font-weight:400;font-synthesis:none;letter-spacing:.3px;';
var CSS = [
/* Menü-Seiten: kräftiger Hintergrund mit Lichtschein oben, ruhige Bühne dahinter */
'.ln-seite.ln-menue{background:radial-gradient(120% 50% at 50% -6%,rgba(178,120,255,.55),rgba(178,120,255,0) 64%),radial-gradient(90% 40% at 100% 100%,rgba(255,120,200,.22),rgba(255,120,200,0) 70%),linear-gradient(180deg,rgba(34,16,88,.95) 0%,rgba(22,11,62,.93) 50%,rgba(13,7,40,.97) 100%)}',
'.ln-seite.ln-menue::before{content:"";position:fixed;inset:0;pointer-events:none;background-image:radial-gradient(circle,rgba(255,255,255,.55) 0 1px,transparent 1.6px),radial-gradient(circle,rgba(255,230,150,.45) 0 1px,transparent 1.6px);background-size:83px 97px,131px 113px;background-position:11px 23px,57px 71px;opacity:.35}',
'.ln-menue .ln-kopf{background:linear-gradient(180deg,rgba(40,18,100,.98) 76%,rgba(40,18,100,0))}',
'.ln-menue .ln-kopf h2{padding:2px 2px 4px;background:linear-gradient(180deg,#fffbd0 0%,#ffe34a 45%,#ffb41e 80%,#ff8a1c 100%);-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;filter:drop-shadow(0 2px 0 #2b1260) drop-shadow(0 0 1.5px #2b1260) drop-shadow(0 0 1.5px #2b1260)}',
/* 📒 Album: „Alles abholen“ + Reiter */
'.ln-alles-karte{display:flex;flex-direction:column;gap:10px;background:radial-gradient(120% 140% at 50% 0%,#ffcf4a 0%,#f59e0b 40%,#b45309 100%) !important;box-shadow:0 6px 0 #78350f,inset 0 2px 0 rgba(255,255,255,.5) !important;color:#3a1a00}',
'.ln-alles-text{display:flex;align-items:center;gap:10px}',
'.ln-alles-sym{font-size:40px}',
'.ln-alles-text b{display:block;' + F + 'font-size:21px;line-height:1.1}',
'.ln-alles-text small{font-size:13px;font-weight:700;opacity:.8}',
'.ln-reiter{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:6px;border-radius:20px;background:rgba(10,5,32,.55);box-shadow:inset 0 0 0 2px rgba(255,255,255,.08)}',
'.ln-reiter-k{position:relative;display:flex;align-items:center;justify-content:center;gap:7px;min-height:50px;padding:6px 8px;border:0;border-radius:15px;color:#fff;' + F + 'font-size:16.5px;line-height:1.05;background:linear-gradient(180deg,#4a3aa8,#33267d);box-shadow:0 3px 0 #1c1250,inset 0 1px 0 rgba(255,255,255,.2)}',
'.ln-reiter-k .ln-sym{font-size:22px}',
'.ln-reiter-k.ln-an{color:#4a1d00;background:linear-gradient(180deg,#fff2a0,#ffc61a 60%,#ff9f1c);box-shadow:0 3px 0 #c2570c,inset 0 1px 0 rgba(255,255,255,.6)}',
'.ln-reiter-k .ln-punkt{position:absolute;top:-9px;left:auto;right:-5px}',
'.ln-reiter-zahl{font-family:system-ui,sans-serif;font-weight:800;font-size:12px;padding:2px 7px;border-radius:99px;background:rgba(0,0,0,.25)}',
/* Startseite: Kacheln kräftiger und edler (tiefe Farben, Glanz, Bildchen in einer Vertiefung, Schrift mit Kontur) */
'.ln-modus{background:radial-gradient(130% 90% at 30% 0%,var(--a) 0%,var(--b) 62%,var(--c,var(--kante)) 135%);box-shadow:0 5px 0 var(--kante),0 10px 18px rgba(0,0,0,.35),inset 0 2px 0 rgba(255,255,255,.45),inset 0 0 0 2px rgba(255,255,255,.14);text-shadow:0 2px 0 var(--kante),0 0 1.5px var(--kante),0 0 1.5px var(--kante)}',
'.ln-modus::after{content:"";position:absolute;right:-18px;bottom:-22px;width:86px;height:86px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.18),rgba(255,255,255,0) 70%);pointer-events:none}',
'.ln-modus .ln-sym{width:50px;height:50px;font-size:31px;background:radial-gradient(circle at 50% 35%,rgba(0,0,0,.08),rgba(0,0,0,.24));box-shadow:inset 0 3px 6px rgba(0,0,0,.28),0 2px 0 rgba(255,255,255,.35);text-shadow:none;filter:drop-shadow(0 3px 3px rgba(0,0,0,.25))}',
'.ln-modus small{text-shadow:0 1px 0 rgba(0,0,0,.25)}',
'.ln-m-karte{--a:#5af0ad;--b:#0b9a64;--kante:#05553a}',
'.ln-m-duell{--a:#ff8fa0;--b:#e0234f;--kante:#7d0b28}',
'.ln-m-endlos{--a:#8fc8ff;--b:#2c62d8;--kante:#14307a}',
'.ln-m-tag{--a:#ffcf5c;--b:#f08a0c;--kante:#8a4204}',
'.ln-modus.ln-zu{--a:#9a91ba;--b:#5c557f;--kante:#26223c}',
/* ⏸ Pause: Knöpfe auf einer Tafel, Ton + Zum Start nebeneinander */
'.ln-pause-karte{display:flex;flex-direction:column;gap:12px;padding:16px 14px;background:linear-gradient(180deg,rgba(82,54,196,.96),rgba(44,28,126,.96)) !important;box-shadow:0 6px 0 #170c4a,0 16px 30px rgba(0,0,0,.4),inset 0 2px 0 rgba(255,255,255,.24),inset 0 0 0 2px rgba(255,255,255,.07)}',
'.ln-pause-reihe{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
'.ln-pause-reihe .ln-knopf{padding-left:8px;padding-right:8px;font-size:17px;gap:6px}',
/* Glücksrad + Spardose im Querformat links übereinander */
'@media (max-height:460px) and (min-width:600px){.ln-startspalte .ln-spar-knopf{left:2px;top:126px}.ln-startspalte .ln-spar-sym{width:48px;height:48px;font-size:26px}}',
'.ln-dock{background:linear-gradient(180deg,rgba(60,36,150,.88),rgba(26,14,70,.92));box-shadow:0 6px 0 rgba(10,5,32,.6),inset 0 2px 0 rgba(255,255,255,.16),inset 0 0 0 2px rgba(255,255,255,.07)}',
'.ln-dockk .ln-sym{filter:drop-shadow(0 3px 4px rgba(0,0,0,.25))}',
'.ln-menue .ln-karte{background:linear-gradient(180deg,#5236c4 0%,#3a2699 46%,#2c1c7e 100%);box-shadow:0 6px 0 #170c4a,0 12px 24px rgba(0,0,0,.32),inset 0 2px 0 rgba(255,255,255,.24),inset 0 0 0 2px rgba(255,255,255,.07)}',
'.ln-menue .ln-karte h3{display:flex;align-items:center;gap:8px;flex-wrap:wrap;text-shadow:0 2px 0 rgba(0,0,0,.25)}',
'.ln-menue .ln-hinweis{opacity:.86}',
'.ln-menue .ln-schalter{background:linear-gradient(180deg,#5236c4 0%,#33228f 100%);box-shadow:0 5px 0 #170c4a,inset 0 2px 0 rgba(255,255,255,.22)}',

/* ⬆️ Ausbau: Kopf mit Schatz */
'.ln-ab-oben{display:flex;flex-direction:column;align-items:center;gap:10px;padding:14px 14px 12px;background:radial-gradient(120% 120% at 50% 0%,#7a52ff 0%,#4b2fc0 45%,#2c1c7e 100%) !important}',
'.ln-ab-schatz{display:flex;align-items:center;gap:10px;line-height:1}',
'.ln-ab-schatz .ln-ab-muenze{font-size:42px;filter:drop-shadow(0 3px 0 rgba(0,0,0,.25))}',
'.ln-ab-schatz b{' + F + 'font-size:clamp(34px,11vw,48px);color:#ffe04a;text-shadow:0 3px 0 #8a4b00,0 0 18px rgba(255,214,60,.45)}',
'.ln-ab-schatz small{' + F + 'font-size:18px;opacity:.85;align-self:flex-end;margin-bottom:5px}',
'.ln-ab-werte{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;width:100%}',
'.ln-ab-werte span{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 4px;border-radius:14px;background:rgba(0,0,0,.2);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.1);text-align:center;min-width:0}',
'.ln-ab-werte small{font-size:11.5px;font-weight:700;opacity:.85;line-height:1.15}',
'.ln-ab-werte b{' + F + 'font-size:19px;color:#ffe9a0;white-space:nowrap}',
/* Kaufmenge ×1 / ×10 / ×100 / MAX */
'.ln-ab-menge{position:sticky;top:52px;z-index:2;display:flex;align-items:center;gap:6px;padding:6px;border-radius:18px;background:rgba(20,10,56,.92);box-shadow:inset 0 0 0 2px rgba(255,255,255,.1),0 6px 14px rgba(0,0,0,.3)}',
'.ln-ab-menge>span{' + F + 'font-size:15px;opacity:.85;padding:0 4px 0 6px;white-space:nowrap}',
'.ln-ab-m{flex:1;min-height:40px;border:0;border-radius:12px;' + F + 'font-size:17px;color:#fff;background:linear-gradient(180deg,#4a3aa8,#33267d);box-shadow:0 3px 0 #1c1250,inset 0 1px 0 rgba(255,255,255,.2)}',
'.ln-ab-m.ln-an{color:#4a1d00;background:linear-gradient(180deg,#fff2a0,#ffc61a 60%,#ff9f1c);box-shadow:0 3px 0 #c2570c,inset 0 1px 0 rgba(255,255,255,.6)}',
'.ln-ab-m:active{transform:translateY(2px)}',
/* eine Verbesserung */
'.ln-ab-karte{position:relative;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:10px;padding:12px 10px 12px 12px;border-radius:22px;background:linear-gradient(180deg,#5236c4 0%,#3a2699 50%,#2c1c7e 100%);box-shadow:0 6px 0 #170c4a,0 12px 22px rgba(0,0,0,.3),inset 0 2px 0 rgba(255,255,255,.22)}',
'.ln-ab-karte.ln-beste{box-shadow:0 6px 0 #170c4a,0 0 0 3px #ffd23f,inset 0 2px 0 rgba(255,255,255,.22)}',
'.ln-ab-tipp{position:absolute;top:-11px;right:14px;padding:3px 10px;border-radius:99px;' + F + 'font-size:13px;color:#4a1d00;background:linear-gradient(180deg,#fff2a0,#ffc61a);box-shadow:0 2px 0 #c2570c;white-space:nowrap}',
'.ln-ab-icon{display:flex;flex-direction:column;align-items:center;gap:5px}',
'.ln-ab-sym{width:60px;height:60px;border-radius:19px;display:flex;align-items:center;justify-content:center;font-size:34px;background:linear-gradient(160deg,var(--a),var(--b));box-shadow:0 4px 0 var(--kante),inset 0 3px 0 rgba(255,255,255,.4),inset 0 -6px 10px rgba(0,0,0,.12);filter:drop-shadow(0 2px 4px rgba(0,0,0,.25))}',
'.ln-ab-stufe{' + F + 'font-size:13px;padding:2px 8px;border-radius:99px;background:rgba(0,0,0,.32);color:#ffe9a0;white-space:nowrap}',
'.ln-ab-mitte{min-width:0;display:flex;flex-direction:column;gap:4px}',
'.ln-ab-name{' + F + 'font-size:19px;line-height:1.05}',
'.ln-ab-text{font-size:12.5px;opacity:.82;line-height:1.25}',
'.ln-ab-wirkung{display:flex;align-items:center;gap:6px;flex-wrap:wrap;' + F + 'font-size:15px}',
'.ln-ab-wirkung span{opacity:.8}',
'.ln-ab-wirkung i{font-style:normal;color:#9dffb8}',
'.ln-ab-wirkung em{font-style:normal;color:#9dffb8}',
'.ln-ab-meilen{display:flex;flex-direction:column;gap:3px}',
'.ln-ab-meilen small{font-size:11.5px;font-weight:700;opacity:.8}',
'.ln-ab-meilen .ln-a-balken{display:block;height:7px;border-radius:5px;background:rgba(0,0,0,.3);overflow:hidden}',
'.ln-ab-meilen .ln-a-balken i{display:block;height:100%;border-radius:5px;background:linear-gradient(90deg,#ffe066,#ff9f1c)}',
/* der Kauf-Knopf */
'.ln-ab-kauf{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:92px;min-height:70px;padding:6px 10px;border:0;border-radius:18px;color:#fff;background:linear-gradient(180deg,#6b5bb8,#4a3d8c);box-shadow:0 5px 0 #2a2160,inset 0 2px 0 rgba(255,255,255,.2);opacity:.9;transition:transform .08s,box-shadow .08s}',
'.ln-ab-kauf.ln-kann{color:#063d1a;background:linear-gradient(180deg,#9dffc4,#34d66f 55%,#16a34a);box-shadow:0 5px 0 #15803d,inset 0 2px 0 rgba(255,255,255,.5);opacity:1}',
'.ln-ab-kauf:active{transform:translateY(4px);box-shadow:0 1px 0 #15803d}',
'.ln-ab-plus{' + F + 'font-size:18px;line-height:1}',
'.ln-ab-preis{' + F + 'font-size:16px;line-height:1;white-space:nowrap;padding:3px 7px;border-radius:99px;background:rgba(0,0,0,.18)}',
'.ln-ab-kauf.ln-kann .ln-ab-preis{background:rgba(255,255,255,.35)}',
'@media (max-width:380px){.ln-ab-sym{width:50px;height:50px;font-size:28px;border-radius:16px}.ln-ab-kauf{min-width:80px}.ln-ab-name{font-size:17px}.ln-ab-karte{gap:8px;padding:10px 8px 10px 10px}}',
'.ln-ab-liste{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(340px,100%),1fr));gap:16px 12px;padding-top:4px}',
'.ln-ab-plopp{animation:ln-ab-plopp .45s cubic-bezier(.3,1.8,.5,1)}',
'@keyframes ln-ab-plopp{0%{transform:scale(1)}40%{transform:scale(1.06)}100%{transform:scale(1)}}',
/* 🐷 Spardose auf der Startseite (links oben, gegenüber vom Glücksrad) */
'.ln-spar-knopf{position:absolute;z-index:3;top:58px;left:0;border:0;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;padding:0;background:none;color:#fff;' + F + 'font-size:13px}',
'.ln-spar-sym{width:58px;height:58px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:32px;background:radial-gradient(circle at 35% 30%,#ffe0ef,#ec4899 72%);box-shadow:0 4px 0 #8f1d57,0 0 0 3px #fff,0 0 18px rgba(255,120,190,.55)}',
'.ln-spar-knopf.ln-voll .ln-spar-sym{box-shadow:0 4px 0 #8f1d57,0 0 0 3px #ffd23f,0 0 22px 6px rgba(255,210,63,.7)}',
'.ln-spar-knopf b{font-weight:400;padding:1px 8px;border-radius:99px;background:#ec4899;box-shadow:0 2px 0 #8f1d57;white-space:nowrap}',
'.ln-spar-knopf.ln-hat b{background:linear-gradient(180deg,#fff2a0,#ffc61a);color:#4a1d00;box-shadow:0 2px 0 #c2570c}'
].join('\n');
var altStil = L.stilEinbauen;
L.stilEinbauen = function () {
  altStil();
  if (document.getElementById('ln-stil-ausbau')) return;
  var s = document.createElement('style'); s.id = 'ln-stil-ausbau'; s.textContent = CSS;
  document.head.appendChild(s);
};

/* ---------- die Ausbau-Seite ---------- */
var altSeiten = L.Seiten;
L.Seiten = function (S) {
  var P = altSeiten(S), D = S.daten;
  P.ausbau = function (merken) {
    D.ausbauGesehen = (D.stat && D.stat.spiele) || 0;          // das rote „!“ an „Ausbau“ erst nach der nächsten Runde wieder
    var alteSeite = S.wurzel.querySelector('.ln-seite'), y = merken && alteSeite ? alteSeite.scrollTop : 0;
    D.set = D.set || {};
    var menge = D.set.kauf || 1, f = L.talerFaktor(D), beste = besterKauf(D);
    var oben = h('div', { class: 'ln-karte ln-ab-oben' },
      h('div', { class: 'ln-ab-schatz' }, h('span', { class: 'ln-ab-muenze', text: '🪙' }), h('b', { text: L.kurz(D.taler) }), h('small', { text: 'monedas' })),
      h('div', { class: 'ln-ab-werte' },
        h('span', null, h('small', { text: '📈 por nivel' }), h('b', { text: '≈ +' + L.kurz(RUNDE * f) })),
        h('span', null, h('small', { text: '💰 Multiplicador' }), h('b', { text: malText(f) })),
        h('span', null, h('small', { text: '🏁 Hitos' }), h('b', { text: String(L.meilensteine(D)) }))));
    var leiste = h('div', { class: 'ln-ab-menge' }, h('span', { text: 'Comprar:' }), [1, 10, 100, 'max'].map(function (m) {
      var b = h('button', { class: 'ln-ab-m' + (m === menge ? ' ln-an' : ''), type: 'button', text: m === 'max' ? 'MAX' : '×' + m });
      b.addEventListener('click', function () { L.Klang.klick(); D.set.kauf = m; S.speichere(); P.ausbau(true); });
      return b;
    }));
    var karten = AUSBAU.map(function (a) { return karte(a, a.id === beste, menge); });
    S.zeige(P.seite('Mejoras', P.start, [oben, leiste, h('div', { class: 'ln-ab-liste' }, karten)].concat([h('p', { class: 'ln-hinweis', style: { 'text-align': 'center' },
      text: 'Ganas monedas en cada nivel, duelo y festín del día, en la fiebre del oro… ¡y de la 🐷 hucha! Los niveles más altos dan cada vez más.' })]), 'ln-menue'), 'ausbau');
    if (merken) {
      var neu = S.wurzel.querySelector('.ln-seite'), sp = neu && neu.querySelector('.ln-spalte');
      if (sp) sp.classList.remove('ln-ein');          // nach dem Kaufen nicht alles neu hereinhüpfen lassen
      if (neu && y) neu.scrollTop = y;
    }
  };
  function karte(a, istBeste, menge) {
    var s = stufe(D, a.id), n = menge === 'max' ? leistbar(a, s, D.taler) : menge, zeigN = n || 1;
    var preis = kosten(a, s, zeigN), kann = D.taler >= preis;
    var vor = meilenVor(s), nach = meilenNach(s), anteil = (s - vor) / (nach - vor);
    var kauf = h('button', { class: 'ln-ab-kauf' + (kann ? ' ln-kann' : ''), type: 'button' },
      h('span', { class: 'ln-ab-plus', text: '⬆️ +' + zeigN }), h('span', { class: 'ln-ab-preis', text: '🪙 ' + L.kurz(preis) }));
    var k = h('div', { class: 'ln-ab-karte' + (istBeste ? ' ln-beste' : ''), style: { '--a': a.farbe[0], '--b': a.farbe[1], '--kante': a.farbe[2] } },
      istBeste ? h('span', { class: 'ln-ab-tipp', text: '💡 Mejor compra' }) : null,
      h('div', { class: 'ln-ab-icon' }, h('span', { class: 'ln-ab-sym', text: a.sym }), h('b', { class: 'ln-ab-stufe', text: 'Nv. ' + L.kurz(s) })),
      h('div', { class: 'ln-ab-mitte' },
        h('b', { class: 'ln-ab-name', text: a.name }),
        h('span', { class: 'ln-ab-text', text: a.text }),
        h('div', { class: 'ln-ab-wirkung' }, h('span', { text: wirkung(D, a, s) }), h('i', { text: '→' }), h('em', { text: wirkung(D, a, s + zeigN) })),
        h('div', { class: 'ln-ab-meilen' }, h('i', { class: 'ln-a-balken' }, h('i', { style: { width: Math.round(anteil * 100) + '%' } })),
          h('small', { text: '🏁 Nv. ' + nach + ': todas las monedas ' + malText(MEILEN_JE) }))),
      kauf);
    kauf.addEventListener('click', function () {
      L.Klang.klick();
      if (!kann) { S.toast('🪙 Te faltan ' + L.kurz(preis - D.taler) + ' monedas: ¡juega unos niveles!'); return; }
      var msVorher = L.meilensteine(D);
      D.taler -= preis; D.ausbau[a.id] = s + zeigN;
      if (a.id === 'spar' && !s) D.sparSeit = Date.now();        // die Spardose fängt jetzt an zu sammeln
      S.speichere();
      var msNeu = L.meilensteine(D) - msVorher;
      L.Klang.muenze();                                      // ruhig: nur der Münz-Klang, beim Meilenstein ein kleines Trara
      if (msNeu > 0) { L.Klang.trara(false); try { L.konfetti(S.wurzel, 25); } catch (e) { /* egal */ } }
      P.ausbau(true);
      var neuK = S.wurzel.querySelectorAll('.ln-ab-karte')[AUSBAU.indexOf(a)]; if (neuK) neuK.classList.add('ln-ab-plopp');
      S.toast(msNeu > 0 ? '🏁 ¡Hito! ' + a.name + ' Nv. ' + (s + zeigN) + ' – ¡todas las monedas ' + malText(Math.pow(MEILEN_JE, msNeu)) + '!' :
        '⬆️ ' + a.name + ' – nivel ' + (s + zeigN) + '!', '↩ Deshacer', function () {
        D.taler += preis; D.ausbau[a.id] = s; if (a.id === 'spar' && !s) delete D.sparSeit; S.speichere(); P.ausbau(true);
      });
    });
    return k;
  }
  return P;
};
})();
/* 🕳️ Loch Nimmersatt – Teil 9d: 🎡 Tages-Glücksrad.
   Einmal pro Tag darf man drehen und gewinnt Taler. Das Rad ist ein gemaltes Bild, gedreht wird per CSS –
   ganz leicht fürs Handy. */
(function () {
'use strict';
var L = window.LochTeile, h = L.h;

var FELDER = [
  { t: 20, f: '#ff6b8a' }, { t: 50, f: '#ffc93c' }, { t: 15, f: '#5fd3ff' }, { t: 30, f: '#7ee07a' },
  { t: 100, f: '#b98cff', selten: true }, { t: 25, f: '#ff9f43' }, { t: 40, f: '#4dd8c0' }, { t: 20, f: '#ff7ad9' }
];
function gewicht(f) { return f.selten ? 0.6 : f.t >= 50 ? 1.2 : 2; }

L.radHeute = function (S) { return S.daten.rad !== S.heute(); };

function radBild(px, mal) {
  var c = document.createElement('canvas'); c.width = c.height = px; var g = c.getContext('2d', { willReadFrequently: true }), m = px / 2, R = m - 6, n = FELDER.length;
  g.translate(m, m);
  for (var i = 0; i < n; i++) {
    var a0 = -Math.PI / 2 + (i - 0.5) / n * Math.PI * 2, a1 = a0 + Math.PI * 2 / n;
    g.fillStyle = FELDER[i].f; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, a0, a1); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = px * 0.012; g.stroke();
    g.save(); g.rotate((a0 + a1) / 2);
    g.fillStyle = '#fff'; g.strokeStyle = 'rgba(40,20,90,.55)'; g.lineWidth = px * 0.014; g.textAlign = 'right'; g.textBaseline = 'middle';
    var wort = L.kurz ? L.kurz(Math.round(FELDER[i].t * (mal || 1))) : String(FELDER[i].t);     // Gewinne wachsen mit (spätere Level + Ausbau)
    g.font = '400 ' + Math.round(px * (wort.length >= 5 ? 0.075 : wort.length >= 3 ? 0.1 : 0.11)) + 'px "LochSchrift", "Arial Rounded MT Bold", sans-serif';
    g.strokeText(wort, R * 0.86, 0); g.fillText(wort, R * 0.86, 0);
    g.font = Math.round(px * 0.07) + 'px sans-serif'; g.fillText(FELDER[i].selten ? '💎' : '🪙', R * 0.47, 0);
    g.restore();
  }
  // Goldrand mit Lämpchen
  g.lineWidth = px * 0.035; g.strokeStyle = '#ffd23f'; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.stroke();
  for (i = 0; i < n * 2; i++) { var a = i / (n * 2) * Math.PI * 2; g.fillStyle = i % 2 ? '#fff6c8' : '#ff9f1c'; g.beginPath(); g.arc(Math.cos(a) * R, Math.sin(a) * R, px * 0.014, 0, Math.PI * 2); g.fill(); }
  return c;
}

L.Gluecksrad = function (S, P) {
  var D = S.daten, schon = !L.radHeute(S), K = L.Klang;
  var mal = L.talerFaktor ? L.talerFaktor(D) : 1;
  var rad = radBild(560, mal); rad.className = 'ln-rad-bild';
  var mitte = h('div', { class: 'ln-rad-mitte', text: '🕳️' });
  var zeiger = h('div', { class: 'ln-rad-zeiger' });
  var buehne = h('div', { class: 'ln-rad' }, rad, mitte, zeiger);
  var info = h('p', { class: 'ln-hinweis ln-rad-info', text: schon ? 'Hoy ya giraste. ¡Mañana podrás girar otra vez! 🌙' : 'Puedes girar una vez al día. ¡Buena suerte!' });
  var knopf = L.knopf('🎡', schon ? '¡Mañana otra vez!' : '¡Girar!', drehen, schon ? 'ln-breit' : 'ln-haupt ln-breit ln-glanz ln-gold');
  if (schon) knopf.disabled = true;
  var dreht = false;
  function drehen() {
    if (dreht || !L.radHeute(S)) return;
    dreht = true; knopf.disabled = true;
    // Gewinn auslosen
    var summe = FELDER.reduce(function (a, f) { return a + gewicht(f); }, 0), z = Math.random() * summe, wahl = 0;
    for (var i = 0; i < FELDER.length; i++) { z -= gewicht(FELDER[i]); if (z <= 0) { wahl = i; break; } }
    var feld = 360 / FELDER.length, ziel = 360 * 6 - wahl * feld + (Math.random() - 0.5) * feld * 0.6;
    D.rad = S.heute(); S.speichere();   // sofort merken: Neu laden gibt keinen zweiten Dreh
    rad.style.transition = 'transform 4.6s cubic-bezier(.12,.72,.12,1)';
    rad.style.transform = 'rotate(' + ziel + 'deg)';
    // Klick-Geräusche, wenn ein Feld am Zeiger vorbeirauscht
    var letztes = -1, t0 = performance.now();
    (function tick() {
      if (!rad.isConnected) return;
      var m = getComputedStyle(rad).transform, w = 0;
      if (m && m !== 'none') { var v = m.split('(')[1].split(')')[0].split(','); w = Math.atan2(+v[1], +v[0]) * 180 / Math.PI; }
      var f = Math.floor(((w + 360 + feld / 2) % 360) / feld);
      if (f !== letztes) { letztes = f; K.geschenkTick(); }
      if (performance.now() - t0 < 4700) requestAnimationFrame(tick);
    })();
    setTimeout(function () {
      var gew = Math.round(FELDER[wahl].t * mal), gross = FELDER[wahl].t >= 50;
      if (!rad.isConnected) { D.taler += gew; S.speichere(); return; }
      D.taler += gew; S.speichere();
      K.trara(gross); if (gross) K.applaus(2);
      try { L.konfetti(S.wurzel, gross ? 80 : 45); if (gross) L.feuerwerk(S.wurzel, { raketen: 5, dauer: 1.8 }); } catch (e) { /* egal */ }
      info.textContent = '';
      info.appendChild(h('span', { class: 'ln-rad-gewinn', text: '🪙 +' + L.kurz(gew) + ' monedas!' }));
      var pille = buehne.closest('.ln-seite').querySelector('.ln-taler span:last-child'); if (pille) pille.textContent = L.kurz(D.taler);
      knopf.lastChild.textContent = '¡Mañana otra vez!'; knopf.classList.remove('ln-haupt', 'ln-glanz', 'ln-gold');
    }, 4750);
  }
  var karte = h('div', { class: 'ln-karte ln-rad-karte' }, buehne, info);
  S.zeige(P.seite('Ruleta', P.start, [karte, h('div', { class: 'ln-atmen' }, knopf)], 'ln-menue'), 'rad');
};
})();
/* 🕳️ Loch Nimmersatt – Teil 10: alles zusammenstecken.
   window.LochSpiel.start(platz, { speicher, heim, onNext }) → { back(), zumStart(), startDa(), stand(), weiter(), stop() } */
(function () {
'use strict';
var L = window.LochTeile, h = L.h;

function leer() {
  return {
    v: 1, level: 1, sterne: {}, taler: 0,
    ausbau: { start: 0, zeit: 0, sog: 0, tempo: 0, glueck: 0, taler: 0, spar: 0 },
    loch: L.lochStandard(), lochBesitz: { farbe: [], muster: [], leuchten: [], deko: [] }, abz: {},
    stat: { gefressen: 0, sorte: {}, bosse: 0, bossTypen: {}, hochhaeuser: 0, besteSerie: 0, duellSiege: 0, duelle: 0, endlosWelten: 0, groesste: 0, sternExtras: 0, spiele: 0, aufgaben: 0, geschenke: 0 },
    set: { ton: true, musik: true, vib: true, grafik: 'schoen' }, tage: {}, duellNr: 0, kurz: '', schatz: {}, album: {}, albumVoll: {}, albumNeu: 0,
    sause: {}, sauseRekord: {}, sauseZeit: {}
  };
}
function mische(basis, d) {
  for (var k in d) {
    var v = d[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && basis[k] && typeof basis[k] === 'object' && !Array.isArray(basis[k])) mische(basis[k], v);
    else basis[k] = v;
  }
  return basis;
}
function zwei(x) { return ('0' + x).slice(-2); }
function hash(s) { var x = 2166136261; for (var i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }

window.LochSpiel = {
  start: function (platz, opts) {
    opts = opts || {};
    L.stilEinbauen();
    var key = opts.speicher || 'spiele-ecke-loch';
    var S = { opts: opts, ort: '', runde: null, motor: null };
    function laden() { try { var s = localStorage.getItem(key); if (s) return mische(leer(), JSON.parse(s)); } catch (e) { /* neu */ } return leer(); }
    S.daten = laden();

    var buehne = h('div', { class: 'ln-buehne', style: { position: 'absolute', inset: '0' } });
    var wurzel = h('div', { class: 'ln-wurzel' }, buehne);
    S.wurzel = wurzel;
    platz.innerHTML = ''; platz.appendChild(wurzel);

    S.heute = function () { var d = new Date(); return d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate()); };
    S.speichere = function () {
      S.daten.kurz = 'Nivel ' + S.daten.level + ' · 🪙 ' + S.daten.taler;
      try { localStorage.setItem(key, JSON.stringify(S.daten)); } catch (e) { /* voll */ }
    };
    S.look = function () { return L.lookAus(S.daten.loch); };
    S.lochName = function () { var n = (S.daten.loch && S.daten.loch.name || '').trim(); return n || 'Tú'; };
    S.tonSetzen = function () {
      var K = L.Klang, D = S.daten;
      K.an = !!D.set.ton; K.musikAn = !!D.set.musik; K.vib = !!D.set.vib;
      if (!K.musikAn || !K.an) K.musik(false);
    };
    S.toast = function (text, aktion, fn) {
      var alt = wurzel.querySelector('.ln-toast'); if (alt) alt.remove();
      var t = h('div', { class: 'ln-toast' }, text, aktion ? L.knopf(null, aktion, function () { t.remove(); fn(); }, 'ln-klein') : null);
      if (aktion) t.lastChild.style.marginLeft = '10px';
      wurzel.appendChild(t); setTimeout(function () { t.remove(); }, aktion ? 6000 : 3200);
    };
    S.zeige = function (el, ort) {
      var alt = wurzel.querySelectorAll('.ln-seite'); for (var i = 0; i < alt.length; i++) alt[i].remove();
      if (S.ort === 'werkstatt' && ort !== 'werkstatt') { S.kamera(); S.vorschauLook(); }   // Werkstatt verlassen: Kamera + Look wie gespeichert
      wurzel.appendChild(el); S.ort = ort;
      S._kamZielEl = el.querySelector('.ln-kamziel');   // dort soll das Loch im Bild stehen (freier Fleck)
      if (ort !== 'ende') S.hintergrund();   // hinter jedem Menü lebt die Welt
    };
    S.startseite = function () { if (S.runde) { S.runde.stopp(); S.runde = null; } S.P.start(); };
    S.motorNeu = function () { S.hintergrundAus(); if (S.motor) { S.motor.zerstoeren(); S.motor = null; } };

    /* ---- 3D-Motor nur einmal bauen ---- */
    var motorWarte = null;
    function motorBereit() {
      if (S.motor) return Promise.resolve();
      if (!motorWarte) {
        var m = new L.Motor(buehne, { qualitaet: S.daten.set.grafik === 'schnell' ? 'schnell' : 'schoen' });
        motorWarte = m.init().then(function () { S.motor = m; motorWarte = null; }, function (e) { motorWarte = null; throw e; });
      }
      return motorWarte;
    }

    /* ---- Lebendige Welt hinter den Menüs: ein Loch fährt von selbst herum und frisst ---- */
    var hinterWunsch = null, hinterNr = 0;
    S.hintergrund = function (cfg) {
      if (S.ort === 'spiel') return;
      if (!cfg && (S.vorschau || hinterWunsch)) return;        // es läuft schon eine – die darf bleiben
      cfg = cfg || L.levelCfg(S.daten.level);
      if (hinterWunsch && hinterWunsch.thema === cfg.thema && hinterWunsch.stimmung === cfg.stimmung) return;
      var w = hinterWunsch = { vorschau: true, autopilot: true, autoStaerke: 0.85, modus: 'vorschau', thema: cfg.thema, stimmung: cfg.stimmung,
        stufe: Math.min(1, cfg.stufe || 0), seed: (cfg.seed || 1) + 77 + hinterNr * 131, zoom: kamZoom };
      motorBereit().then(function () {
        setTimeout(function () {
          if (hinterWunsch !== w || S.ort === 'spiel' || S.ort === 'ende') return;
          if (S.vorschau) { S.vorschau.stopp(); S.vorschau = null; }
          try {
            S.vorschau = L.Runde(S, w);
            S.vorschau.onFertig = function () {             // Welt fast leer gefressen → die nächste Welt
              var reihe = L.THEMEN_REIHE, i = (reihe.indexOf(w.thema) + 1) % reihe.length;
              hinterNr++; hinterWunsch = null;
              S.hintergrund({ thema: reihe[i], stimmung: ['sommer', 'herbst', 'sommer', 'winter', 'nacht'][hinterNr % 5], stufe: 0, seed: 400 + hinterNr * 53 });
            };
            S.motor.kamVersatz = S._kamVersatz || 0;
            if (S._vorschauLook) S.motor.setzeLook(S.vorschau.du.loch, S._vorschauLook);
            buehne.classList.add('ln-da');
          } catch (e) { console.error(e); }
        }, 30);
      }, function () { /* kein 3D – dann bleibt der bunte Hintergrund */ });
    };
    S.hintergrundAus = function () { hinterWunsch = null; if (S.vorschau) { S.vorschau.stopp(); S.vorschau = null; } };
    S.vorschauLook = function () { S.vorschauLookSetzen(S.look()); };
    S.vorschauLookSetzen = function (look) { S._vorschauLook = look; if (S.vorschau && S.motor) S.motor.setzeLook(S.vorschau.du.loch, look); };
    /* Kamera hinter den Menüs: normal etwas weiter weg; in der Werkstatt nah dran und das Loch weiter oben im Bild */
    var kamZoom = 1.15;
    S.kamera = function (zoom, versatz) {
      kamZoom = zoom || 1.15; S._kamVersatz = versatz || 0;
      if (S.vorschau) S.vorschau.cfg.zoom = kamZoom;
      if (S.motor) S.motor.kamVersatz = S._kamVersatz;
      if (!versatz) S._vorschauLook = null;
    };
    /* ↺ Zurücksetzen: Fortschritt weg, die Einstellungen (Ton, Musik, Grafik, Spielstufe) bleiben, wie man sie mag.
       Das Loch hinter dem Menü bekommt gleich wieder das passende Aussehen. */
    S.zuruecksetzen = function () {
      var set = S.daten.set; S.daten = leer(); if (set) S.daten.set = Object.assign(S.daten.set || {}, set);
      S.P = L.Seiten(S); S.speichere(); S.tonSetzen(); S.vorschauLook(); S.P.start();
    };
    S.wiederherstellen = function () { if (!S.sicherung) return; S.daten = mische(leer(), JSON.parse(S.sicherung)); S.P = L.Seiten(S); S.speichere(); S.tonSetzen(); S.vorschauLook(); S.P.start(); S.toast('↩ ¡Todo recuperado!'); };

    /* ---- Spiel-Einstellungen für die Spielarten ---- */
    S.duellCfg = function () {
      var D = S.daten; D.duellNr = (D.duellNr || 0) + 1;
      var welten = ['dorf', 'obst', 'zimmer', 'hof', 'spielplatz', 'supermarkt', 'bahnhof', 'rummel', 'strand', 'baustelle', 'suess', 'weihnacht', 'weltraum', 'stadt'], thema = welten[D.duellNr % welten.length];
      return { modus: 'duell', thema: thema, seed: (Date.now() % 100000) + 17, stimmung: ['sommer', 'herbst', 'sommer', 'winter'][D.duellNr % 4], stufe: 0, zeit: 150, bots: 5,
        botStaerke: Math.min(0.6, 0.2 + 0.05 * (D.stat.duellSiege || 0)),
        ansage: ['⚔️ ¡Duelo de agujeros!', 'Sé el agujero más grande: ¡los grandes se tragan a los pequeños!'] };
    };
    /* 🏙️ Endlos-Stadt „Wie groß wird deine Stadt?“: eine kleine Welt, dahinter Zaun um Zaun immer größere Welten.
       Jeder Durchbruch bringt Zeit – wie weit kommst du? (offen ab Level S.STADT_AB) */
    S.STADT_AB = 5;
    S.stadtOffen = function () { return S.daten.level > S.STADT_AB; };
    S.endlosCfg = function () {
      var seed = 7000 + (Date.now() % 100000), rnd = L.zufall(seed);
      var start = ['obst', 'zimmer', 'suess', 'spielplatz', 'strand', 'rummel', 'supermarkt', 'bahnhof'].filter(function (k) { return !!L.THEMEN[k]; });
      return { modus: 'endlos', endlosRinge: true, thema: start[Math.floor(rnd() * start.length)], seed: seed, stimmung: ['sommer', 'herbst', 'sommer', 'winter'][Math.floor(rnd() * 4)],
        stufe: 0, zeit: 160, welten: 0, ansage: ['🏙️ ¿Qué tan grande será tu ciudad?', 'Cómete cerca tras cerca: ¡cada cerca rota te da tiempo!'] };
    };
    /* 💎 Schatzkammer k: freigeschaltet, sobald Level 3·k geschafft ist */
    S.SCHATZ_ALLE = 3;
    S.schatzOffen = function (k) { return S.daten.level > k * S.SCHATZ_ALLE; };
    S.schatzNeu = function () { var D = S.daten, k = Math.floor((D.level - 1) / S.SCHATZ_ALLE); for (var i = 1; i <= k; i++) if (!S.bonusWar(i)) return i; return 0; };
    /* Parade und Schatzkammer merken sich getrennt (alte Spielstände: Schatzkammer 2/4 … zählt nicht als Parade) */
    S.bonusSchluessel = function (k) { return S.istParade(k) ? 'p' + k : String(k); };
    S.bonusWar = function (k) { return !!S.daten.schatz[S.bonusSchluessel(k)]; };
    /* Bonus-Level im Wechsel: 1., 3., 5. … = 💎 Schatzkammer, 2., 4., 6. … = 🎪 Riesen-Parade */
    S.istParade = function (k) { return k % 2 === 0 && !!L.THEMEN.parade; };
    S.schatzCfg = function (k) {
      if (S.istParade(k)) return { modus: 'schatz', parade: true, nr: k, thema: 'parade', seed: 7301 + k * 389, stimmung: k % 4 === 0 ? 'herbst' : 'sommer', stufe: Math.min(3, Math.floor((k - 1) / 3)), zeit: L.THEMEN.parade.zeit,
        ansage: ['🎪 ¡Desfile de gigantes!', 'Todos los gigantes a la vez: ¡del más pequeño al más grande!'] };
      return { modus: 'schatz', nr: k, thema: 'schatz', seed: 9001 + k * 577, stimmung: 'schatz', stufe: Math.min(3, Math.floor((k - 1) / 3)), zeit: L.THEMEN.schatz.zeit,
        ansage: ['💎 ¡Cámara del tesoro!', 'Cada tesoro da monedas: ¡atrápalo todo!'] };
    };
    /* 🎉 Große Sause k: nach jedem 5. Level eine Fress-Orgie (man kann nicht verlieren) – im Wechsel 🏙️ Turm-Schlucht, 🁢 Domino-Allee, 🏔️ Rutsch-Berg */
    S.SAUSE_ALLE = 5;
    S.SAUSE_ARTEN = { turm: { sym: '🏙️', name: 'Cañón de Torres', text: 'Rascacielos por encima de las nubes: ¡cómetelos piso a piso!', ganz: '🌆|toda la ciudad' },
      domino: { sym: '🎳', name: 'Avenida Dominó', text: 'Cada cosa es un poco más grande que la anterior: ¡come avenida arriba!', ganz: '🎳|toda la avenida' },
      berg: { sym: '🏔️', name: 'Monte Avalancha', text: 'Avalancha tras avalancha viene hacia ti, ¡hasta la Roca Gigante!', ganz: '🏔️|toda la montaña' } };
    S.sauseWerte = function (k) { var w = (S.daten.sause || {})[k]; return typeof w === 'number' ? { d: w, t: 0 } : w || null; };
    S.sauseArt = function (k) {
      var reihe = ['turm', 'domino', 'berg'].filter(function (a) { return !!L.THEMEN['sause_' + a]; });
      return reihe.length ? reihe[(k - 1) % reihe.length] : null;
    };
    S.sauseDa = function () { return !!L.SauseLogik && !!S.sauseArt(1); };
    S.sauseOffen = function (k) { return S.sauseDa() && S.daten.level > k * S.SAUSE_ALLE; };
    S.sauseWar = function (k) { return !!(S.daten.sause || {})[k]; };
    S.sauseNeu = function () { if (!S.sauseDa()) return 0; var k = Math.floor((S.daten.level - 1) / S.SAUSE_ALLE); for (var i = 1; i <= k; i++) if (!S.sauseWar(i)) return i; return 0; };
    S.sauseCfg = function (k, art) {
      art = art || S.sauseArt(k); var A = S.SAUSE_ARTEN[art], th = L.THEMEN['sause_' + art];
      return { modus: 'sause', sorte: art, nr: k, thema: 'sause_' + art, seed: 3100 + k * 733, stimmung: ['sommer', 'herbst', 'sommer', 'nacht', 'winter'][(k - 1) % 5],
        stufe: 0, zeit: th.zeit, C: th.C, ohneMini: true, ohneVerkehr: true, ohneUeberraschung: true, ohneExtras: true, ohneGummi: true,
        ansage: ['🎉 Gran Fiesta: ' + A.sym + ' ' + A.name, A.text] };
    };
    S.tagesCfg = function () {
      var tag = S.heute(), x = hash('loch-' + tag), reihe = L.THEMEN_REIHE;
      return { modus: 'tages', tag: tag, thema: reihe[x % reihe.length], seed: x % 1000000, stimmung: ['sommer', 'herbst', 'nacht', 'winter'][(x >> 4) % 4], stufe: 1, zeit: 120,
        ansage: ['📅 Festín del día', 'Hoy es igual para todos. ¿Harás muchos puntos?'] };
    };

    /* ---- eine Runde starten ---- */
    var ladeEl = null;
    function ladeAnzeige(an) {
      if (an && !ladeEl) { ladeEl = h('div', { class: 'ln-laden' }, L.maskottchen(), h('div', { text: 'Construyendo el mundo …' })); wurzel.appendChild(ladeEl); }
      if (!an && ladeEl) { ladeEl.remove(); ladeEl = null; }
    }
    S.spiele = function (cfg) {
      L.Klang.wecken();
      if (S.runde) { S.runde.stopp(); S.runde = null; }
      S.hintergrundAus(); S._kamVersatz = 0; S._kamZielEl = null; if (S.motor) { S.motor.kamVersatz = 0; S.motor.kamZielY = null; }
      ladeAnzeige(true);
      var alt = wurzel.querySelectorAll('.ln-seite'); for (var i = 0; i < alt.length; i++) alt[i].remove();
      S.ort = 'spiel';
      motorBereit().then(function () {
        setTimeout(function () {
          try { S.runde = L.Runde(S, cfg); window.__loch = S; buehne.classList.add('ln-da'); }
          catch (e) { console.error(e); S.toast('😕 Algo salió mal. Inténtalo otra vez.'); S.P.start(); }
          ladeAnzeige(false);
        }, 40);
      }, function (e) { console.error(e); ladeAnzeige(false); S.toast('😕 Lo siento, el 3D no funciona en este dispositivo.'); S.P.start(); });
    };
    S.nochmal = function (cfg) { S.spiele(cfg); };
    /* Runde abgebrochen (Pause → Menü / Nochmal): Sticker und schon versprochene Bonus-Taler gehen nicht verloren */
    S.teilGutschrift = function (beute, taler) {
      var D = S.daten, neu = 0;
      Object.keys(beute || {}).forEach(function (k) { if (!L.TYPEN[k] || L.TYPEN[k].extra) return; if (!D.album[k]) neu++; D.album[k] = (D.album[k] || 0) + beute[k]; });
      D.albumNeu = (D.albumNeu || 0) + neu;
      if (taler > 0) D.taler += L.talerMal ? L.talerMal(D, taler) : taler;     // wie am Ende einer Runde: spätere Level + Ausbau = mehr Taler
      S.speichere();
    };

    /* ---- Runde vorbei: Belohnung, Fortschritt, Abzeichen ---- */
    S.rundeEnde = function (erg) {
      var D = S.daten, s = D.stat, cfg = erg.cfg, bel = 0;
      S.runde = null;
      s.spiele++; s.gefressen += erg.gefressen;
      Object.keys(erg.sorte).forEach(function (k) { s.sorte[k] = (s.sorte[k] || 0) + erg.sorte[k]; });
      // 📒 Sticker-Album: jedes gefressene Ding klebt drin
      erg.neuSticker = [];
      Object.keys(erg.beute || {}).forEach(function (k) { if (!L.TYPEN[k] || L.TYPEN[k].extra) return; if (!D.album[k]) erg.neuSticker.push(k); D.album[k] = (D.album[k] || 0) + erg.beute[k]; });
      D.albumNeu = (D.albumNeu || 0) + erg.neuSticker.length;
      if (erg.boss) { s.bosse++; s.bossTypen[cfg.thema] = 1; }
      if (erg.ring && erg.ring.ringe) { s.durchbrueche = (s.durchbrueche || 0) + erg.ring.ringe; s.megaRiesen = (s.megaRiesen || 0) + (erg.ring.riesen || 0); }   // 💥 fürs Album + Abzeichen
      if (erg.ring) s.maxRinge = Math.max(s.maxRinge || 0, erg.ring.ringe || 0);                                   // 🏆 „Schaffst du den 2. Durchbruch?“
      if (cfg.wuerze && erg.modus === 'abenteuer' && erg.sterne >= 1) { s.wuerzen = s.wuerzen || {}; s.wuerzen[cfg.wuerze] = 1; }
      s.hochhaeuser += erg.hochhaeuser; s.besteSerie = Math.max(s.besteSerie, erg.serie); s.sternExtras += erg.sternExtras;
      if (erg.modus !== 'sause') s.groesste = Math.max(s.groesste, erg.groesse);     // die Sause zählt nicht für „größtes Loch“ (sonst wären die Abzeichen geschenkt)
      if (erg.modus === 'abenteuer') {
        bel = erg.sterne * 10 + Math.round(erg.prozent * 20) + (erg.boss ? 15 : 0) + Math.round((erg.restZeit || 0) / 4);
        if (erg.sterne > (D.sterne[cfg.level] || 0)) D.sterne[cfg.level] = erg.sterne;
        if (erg.sterne >= 1 && cfg.level >= D.level) D.level = cfg.level + 1;
        if (cfg.spielart) {          // 🧭 Spielart: zählt fürs Abzeichen „Abenteurer“ und merkt sich die Sterne je Spielart
          s.arten = s.arten || {}; var ak = s.arten[cfg.spielart] = s.arten[cfg.spielart] || { n: 0, sterne: 0 };
          ak.n++; ak.sterne = Math.max(ak.sterne, erg.sterne);
          D.gabelWahl = D.gabelWahl || {}; D.gabelWahl[cfg.level] = cfg.spielart;
        }
      } else if (erg.modus === 'duell') {
        s.duelle++; if (erg.platz === 1) s.duellSiege++;
        bel = [40, 28, 20, 14, 10, 8][erg.platz - 1] || 5;
      } else if (erg.modus === 'endlos') {
        var rg = erg.ring || { ringe: 0, riesen: 0 };
        bel = 10 + rg.ringe * 12 + rg.riesen * 8 + (erg.boss ? 10 : 0);
        s.endlosWelten = Math.max(s.endlosWelten || 0, rg.ringe + 1);
        var rk = D.stadtRekord = D.stadtRekord || { ringe: 0, groesse: 0 };
        erg.rekordAlt = rk.groesse; erg.rekordNeu = erg.groesse > rk.groesse + 1e-6 && rk.groesse > 0;
        rk.groesse = Math.max(rk.groesse, erg.groesse); rk.ringe = Math.max(rk.ringe, rg.ringe);
      } else if (erg.modus === 'schatz') {
        var bs = S.bonusSchluessel(cfg.nr);
        erg.erstesMal = !D.schatz[bs];
        bel = (erg.erstesMal ? 25 : 0) + (erg.boss ? 10 : 0);
        D.schatz[bs] = Math.max(D.schatz[bs] || 0, Math.max(1, erg.sterne));
        if (cfg.parade) s.paradeBest = Math.max(s.paradeBest || 0, erg.riesen || 0);
      } else if (erg.modus === 'sause') {
        /* Rekord: wie groß wurde das Loch? Wer ALLES verputzt, bekommt eine Bestzeit (schneller = besser) */
        D.sause = D.sause || {}; D.sauseRekord = D.sauseRekord || {}; D.sauseZeit = D.sauseZeit || {};
        var su = erg.sause || { geschafft: 0, von: 0, d: erg.groesse * 2 }, dm = Math.round(su.d * 10) / 10, alt = D.sauseRekord[cfg.sorte] || 0;
        var ganz = erg.grund === 'leer', tg = Math.max(1, Math.round(erg.laufzeit || 0)), altZ = D.sauseZeit[cfg.sorte] || 0, wk = D.sause[cfg.nr] || {};
        erg.erstesMal = !D.sause[cfg.nr]; erg.ganz = ganz; erg.zeitGebraucht = tg;
        erg.rekordAlt = alt; erg.rekordNeu = dm > alt + 0.5;
        erg.zeitAlt = altZ; erg.zeitNeu = ganz && (!altZ || tg < altZ);
        D.sause[cfg.nr] = { d: Math.max(wk.d || 0, dm), t: ganz ? Math.min(wk.t || 1e9, tg) : (wk.t || 0) };
        if (dm > alt) D.sauseRekord[cfg.sorte] = dm;
        if (erg.zeitNeu) D.sauseZeit[cfg.sorte] = tg;
        // beim ersten Mal reichlich, danach weniger (sonst wäre „Nochmal Sause“ eine Taler-Maschine) – eine neue Bestzeit lohnt sich immer
        if (erg.erstesMal) bel = erg.sauseBonus = 25 + su.geschafft * 2;
        else { bel = 5 + su.geschafft; erg.goldTaler = Math.round((erg.goldTaler || 0) * 0.25); }
        if (erg.zeitNeu && !erg.erstesMal) bel += 10;
        s.sausen = (s.sausen || 0) + 1; s.sauseGroesste = Math.max(s.sauseGroesste || 0, dm);
      } else if (erg.modus === 'tages') {
        bel = Math.round(erg.prozent * 30) + (D.tage[cfg.tag] == null ? 10 : 0);
        D.tage[cfg.tag] = Math.max(D.tage[cfg.tag] || 0, erg.punkte);
      }
      bel += erg.sternExtras * 5 + (erg.goldTaler || 0);
      /* ⬆️ wie bei Idle-Spielen: spätere Level, 💰 Taler-Bonus und 🏁 Meilensteine machen ALLE Taler mehr (loch-ausbau.js) */
      var tf = L.talerFaktor ? L.talerFaktor(D, erg.modus === 'abenteuer' ? cfg.level : D.level) : 1;
      bel = Math.round(bel * tf);
      if (erg.goldTaler) erg.goldTaler = Math.round(erg.goldTaler * tf);
      if (erg.sauseBonus) erg.sauseBonus = Math.round(erg.sauseBonus * tf);
      erg.schatzBonus = Math.round(25 * tf);
      s.aufgaben = (s.aufgaben || 0) + (erg.aufgaben || 0); s.geschenke = (s.geschenke || 0) + (erg.geschenke || 0);
      if (L.wocheZaehlen) { try { erg.wocheNeu = L.wocheZaehlen(D, erg); } catch (e) { console.error(e); } }      // 📅 Wochen-Aufgaben mitzählen
      D.taler += bel;
      var neu = L.ABZEICHEN.filter(function (a) { if (D.abz[a.id] || !a.ok(D)) return false; D.abz[a.id] = S.heute(); return true; });
      S.speichere();
      S.P.ende(erg, bel, neu);
      /* nach jeder Runde kurz nachsehen, ob es eine neue Fassung gibt (eingespielt wird sie nur auf Knopfdruck) */
      if (opts.onNext) { try { opts.onNext(); } catch (e) { /* egal */ } }
    };

    S.P = L.Seiten(S);
    S.tonSetzen();
    S.P.start();

    function back() {
      if (S.runde && !S.runde.fertig) return S.runde.zurueck();
      if (S.ort !== 'start') { S.P.start(); return true; }
      return false;
    }
    /* Zum Startbildschirm (wie bei allen Spielen der Spiele-Ecke, z. B. beim Zurückkommen in der App):
       läuft eine Runde, steht die Pause mit „▶ Weiterspielen“ da – sonst die Startseite des Spiels */
    function zumStart() {
      if (S.runde && !S.runde.fertig) { if (!S.runde.pause) S.runde.pausieren(); return true; }
      if (S.ort !== 'start') S.P.start();
      return true;
    }
    function taste(e) { if (!wurzel.isConnected) return; if (e.key === 'Escape' && back()) e.preventDefault(); }
    document.addEventListener('keydown', taste);
    function groesse() { if (S.motor) S.motor.groesse(); }
    if (window.ResizeObserver) new ResizeObserver(groesse).observe(wurzel); else window.addEventListener('resize', groesse);
    function sicht() { if (document.hidden) S.speichere(); }
    document.addEventListener('visibilitychange', sicht);

    return {
      back: back,
      zumStart: zumStart,
      startDa: function () { return true; },
      stand: function () { return S.daten.kurz || ''; },
      weiter: function () { groesse(); },
      stop: function () { if (S.runde) { S.runde.stopp(); S.runde = null; } S.hintergrundAus(); S.speichere(); L.Klang.musik(false); document.removeEventListener('keydown', taste); document.removeEventListener('visibilitychange', sicht); },
      wartet: function () { return !!(S.runde && !S.runde.fertig); },   // angefangene Runde, die nur hier im Speicher liegt
      _S: S
    };
  }
};
})();
