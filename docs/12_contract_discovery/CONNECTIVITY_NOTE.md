# Nota de conectividade

O ambiente usado para preparar este pacote não conseguiu resolver DNS externo,
portanto nenhuma chamada à TxLINE foi falsamente registrada como executada.

A primeira execução real deve começar por `probe_guest.py` em uma máquina com
acesso à internet. A falha de conectividade deve ser registrada separadamente
de uma falha da API.
