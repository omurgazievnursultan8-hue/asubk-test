#!/bin/bash
cd "$(dirname "$0")/../.."
l() { echo "== $1 -> $2"; AP=.auth/profile-priemka-b2 timeout 200 node scripts/inspect/priemka-s0b-linkset.mjs "$1" "$2" 2>&1 | grep -E "SAVED|Error" | cut -c1-200; }
l pr-arhivarius ЖЕКШЕНОВ
l pr-arh-a Зайирбеков
l pr-arh-b ИСМАИЛОВ
l pr-arh-v САИДОВ
l pr-zav-r СЫДЫГАЛИЕВ
l pr-registrator ЧИНАЛИЕВ
echo ALLDONE
