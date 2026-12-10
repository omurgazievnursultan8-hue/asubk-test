#!/bin/bash
# first pass of role assignment for the credit-chain accounts
cd /home/azamat/projects/asubk-credit-module/.claude/worktrees/priemka
B="ui-minimal priemka-read-refs asubk.modules.4"
run() { login=$1; shift; node scripts/inspect/priemka-s0a-roles.mjs $login "$@" 2>&1 | cut -c1-300; }
run pr-golfil priemka-read-refs asubk.modules.4 loan-application-head-office
run pr-riski $B loan-application-department
run pr-kredotd $B loan-application-department
run pr-otdzalog $B loan-application-department
run pr-chlen1 $B loan-application-commission
run pr-chlen2 $B loan-application-commission
run pr-predsed $B loan-application-commission
run pr-kurator $B restructuring-curator debt-collection-operator curatorship-worker loan-collateral-viewer
run pr-buh $B
run pr-kurzalog $B loan-collateral-specialist
run pr-komitet $B loan-collateral-committee
run pr-srmik $B restructuring-conclusion-srmik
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
