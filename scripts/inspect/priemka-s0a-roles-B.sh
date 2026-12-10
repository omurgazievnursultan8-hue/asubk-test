#!/bin/bash
cd /home/azamat/projects/asubk-credit-module/.claude/worktrees/priemka
export ADM=2
B="ui-minimal priemka-read-refs asubk.modules.4"
run() { login=$1; shift; node scripts/inspect/priemka-s0a-roles.mjs $login "$@" 2>&1 | cut -c1-300; }
run pr-dpozakl $B restructuring-conclusion-dpo
run pr-sekr $B restructuring-committee-secretary fund-asset-secretary
run pr-dpo $B debt-collection-operator
run pr-opk $B debt-collection-operator
run pr-inspektor $B classification-officer
run pr-kuradm $B curatorship-admin
run pr-zava $B curatorship-head
run pr-imush $B fund-asset-specialist
run pr-zavsra $B fund-asset-head
echo ALLDONE
