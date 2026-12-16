#!/bin/bash
# usage: verify-all.sh <part 1|2>
cd /home/azamat/projects/asubk-credit-module/.claude/worktrees/priemka
export BTNS=1
v() { login=$1; routes=$2; ROUTES=$routes node scripts/inspect/priemka-s0a-check.mjs $login 2>&1 | grep -v "^MENU" | cut -c1-420; }
if [ "$1" = 1 ]; then
v pr-kurator loansCredit,payments,unidentified-receipts,restructuring-applications,collection,loan-guarantee-collateral-agreements,curatorship/my-objects
v pr-buh payments,treasury-registry-entries,payment-period-close,receipts
v pr-kurzalog loan-collateral-items,loan-collateral-agreements,loan-guarantee-collaterals
v pr-komitet loan-collateral-agreements
v pr-srmik restructuring-applications
v pr-otdzalog loan-applications
v pr-predsed loan-application-commissions
v pr-chlen2 loan-application-commissions
fi
if [ "$1" = 2 ]; then
v pr-dpo collection,collection/claims,restructuring-applications
v pr-opk collection,collection/claims
v pr-imush fund-assets
v pr-zavsra fund-assets
v pr-zava curatorship/distribution,curatorship/my-objects,curatorship/changes
v pr-golfil loan-applications
v pr-riski loan-applications
fi
echo ALLDONE
