#!/bin/bash
cd /home/azamat/projects/asubk-credit-module/.claude/worktrees/priemka
export ADM=1
B="ui-minimal priemka-read-refs asubk.modules.4"
run() { login=$1; shift; node scripts/inspect/priemka-s0a-roles.mjs $login "$@" 2>&1 | cut -c1-300; }
run pr-chlen1 $B loan-application-commission
run pr-chlen2 $B loan-application-commission
run pr-predsed $B loan-application-commission
run pr-kurator $B restructuring-curator debt-collection-operator curatorship-worker loan-collateral-viewer
run pr-buh $B
run pr-kurzalog $B loan-collateral-specialist
run pr-komitet $B loan-collateral-committee
run pr-srmik $B restructuring-conclusion-srmik
echo ALLDONE
