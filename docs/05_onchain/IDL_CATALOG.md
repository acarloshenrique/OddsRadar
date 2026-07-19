# IDL TxOracle

## Instruções

### `close_pricing_matrix`
- Argumentos: sem argumentos
- Accounts: `pricing_matrix`, `authority`, `system_program`

### `initialize_pricing_matrix`
- Argumentos: `rows: {'vec': {'defined': {'name': 'ServiceRow'}}}`
- Accounts: `authority`, `pricing_matrix`, `system_program`

### `initialize_treasury_v2`
- Argumentos: sem argumentos
- Accounts: `authority`, `token_treasury_vault`, `token_treasury_pda`, `subscription_token_mint`, `system_program`, `token_program`, `associated_token_program`

### `initialize_usdt_treasury`
- Argumentos: sem argumentos
- Accounts: `authority`, `usdt_treasury_vault`, `usdt_treasury_pda`, `usdt_mint`, `token_program`, `associated_token_program`, `system_program`

### `insert_batch_root`
- Argumentos: `epoch_day: u16`, `hour_of_day: u8`, `minute_of_hour: u8`, `root: {'array': ['u8', 32]}`, `account_bump: u8`
- Accounts: `authority`, `daily_batch_roots`, `system_program`

### `insert_fixtures_root`
- Argumentos: `epoch_day: u16`, `index: u64`, `root: {'array': ['u8', 32]}`
- Accounts: `authority`, `ten_daily_fixtures_roots`, `system_program`

### `insert_scores_root`
- Argumentos: `epoch_day: u16`, `hour_of_day: u8`, `minute_of_hour: u8`, `root: {'array': ['u8', 32]}`
- Accounts: `authority`, `daily_scores_roots`, `system_program`

### `purchase_subscription_token_usdt`
- Argumentos: `txline_amount: u64`
- Accounts: `buyer`, `backend_admin`, `usdt_mint`, `buyer_usdt_account`, `usdt_treasury_vault`, `usdt_treasury_pda`, `subscription_token_mint`, `token_treasury_vault`, `token_treasury_pda`, `buyer_token_account`, `token_program`, `token_2022_program`, `system_program`, `associated_token_program`

### `subscribe`
- Argumentos: `service_level_id: u16`, `weeks: u8`
- Accounts: `user`, `pricing_matrix`, `token_mint`, `user_token_account`, `token_treasury_vault`, `token_treasury_pda`, `token_program`, `system_program`, `associated_token_program`

### `update_pricing_matrix`
- Argumentos: `rows: {'vec': {'defined': {'name': 'ServiceRow'}}}`
- Accounts: `authority`, `pricing_matrix`, `system_program`

### `validate_fixture`
- Argumentos: `snapshot: {'defined': {'name': 'Fixture'}}`, `summary: {'defined': {'name': 'FixtureBatchSummary'}}`, `sub_tree_proof: {'vec': {'defined': {'name': 'ProofNode'}}}`, `main_tree_proof: {'vec': {'defined': {'name': 'ProofNode'}}}`
- Accounts: `ten_daily_fixtures_roots`

### `validate_fixture_batch`
- Argumentos: `index: u8`, `metadata: {'defined': {'name': 'BatchMetadata'}}`, `proof: {'vec': {'defined': {'name': 'ProofNode'}}}`
- Accounts: `ten_daily_fixtures_roots`

### `validate_odds`
- Argumentos: `ts: i64`, `odds_snapshot: {'defined': {'name': 'Odds'}}`, `summary: {'defined': {'name': 'OddsBatchSummary'}}`, `sub_tree_proof: {'vec': {'defined': {'name': 'ProofNode'}}}`, `main_tree_proof: {'vec': {'defined': {'name': 'ProofNode'}}}`
- Accounts: `daily_odds_merkle_roots`

### `validate_stat`
- Argumentos: `ts: i64`, `fixture_summary: {'defined': {'name': 'ScoresBatchSummary'}}`, `fixture_proof: {'vec': {'defined': {'name': 'ProofNode'}}}`, `main_tree_proof: {'vec': {'defined': {'name': 'ProofNode'}}}`, `predicate: {'defined': {'name': 'TraderPredicate'}}`, `stat_a: {'defined': {'name': 'StatTerm'}}`, `stat_b: {'option': {'defined': {'name': 'StatTerm'}}}`, `op: {'option': {'defined': {'name': 'BinaryExpression'}}}`
- Accounts: `daily_scores_merkle_roots`

### `validate_stat_v2`
- Argumentos: `payload: {'defined': {'name': 'StatValidationInput'}}`, `strategy: {'defined': {'name': 'NDimensionalStrategy'}}`
- Accounts: `daily_scores_merkle_roots`

### `validate_stat_v3`
- Argumentos: `payload: {'defined': {'name': 'StatValidationInputV3'}}`, `strategy: {'defined': {'name': 'NDimensionalStrategy'}}`
- Accounts: `daily_scores_merkle_roots`

### `withdraw_usdt`
- Argumentos: `amount: u64`
- Accounts: `authority`, `admin_destination`, `usdt_treasury_vault`, `usdt_treasury_pda`, `usdt_mint`, `token_program`, `associated_token_program`, `system_program`

## Accounts

- `PricingMatrix`

## Events


## Errors

- `6000` `EventNotActive` — Event is not active
- `6001` `PricesMismatch` — Prices and price names arrays must be the same length
- `6002` `InvalidOddsUpdate` — Invalid odds update for this event
- `6003` `InvalidSubTreeProof` — Invalid sub-tree proof. The snapshot does not belong to the summary.
- `6004` `InvalidMainTreeProof` — Invalid main tree proof. The summary does not belong to the on-chain root.
- `6005` `TimeSlotMismatch` — Time slot mismatch between snapshot and on-chain root account.
- `6006` `InvalidTime` — The provided hour or minute is out of the valid range.
- `6007` `RootNotAvailable` — Merkle root for this time slot has not been posted by the oracle.
- `6008` `AccountDiscriminatorMismatch` — Mismatched account discriminator.
- `6009` `InvalidPda` — The provided daily root account does not match the expected PDA.
- `6010` `TimestampMismatch` — The timestamp provided for seed generation does not match the timestamp in the snapshot payload.
- `6011` `SliceError` — Could not slice the account data correctly.
- `6012` `InvalidOwner` — Invalid account owner.
- `6013` `InvalidTimeSlot` — Invalid time slot, must be aligned on a 5-min boundary.
- `6014` `StakeStillLocked` — Stake is still locked and cannot be withdrawn yet.
- `6015` `InvalidRecipient` — Invalid recipient of the financial transaction.
- `6016` `ActiveSubscription` — You already have an active subscription.
- `6017` `Unauthorized` — Unauthorized account updater.
- `6018` `InvalidAccountOwner` — Invalid account owner.
- `6019` `InvalidMintAuthority` — Invalid mint authority.
- `6020` `InvalidMint` — Invalid mint.
- `6021` `PredicateFailed` — Predicate failed.
- `6022` `InvalidFixtureSubTreeProof` — Invalid sub-tree proof for fixture
- `6023` `InvalidStatProof` — Invalid stats proof for event
- `6024` `InvalidStatCombination` — invalid stat combination
- `6025` `MissingSecondStat` — Missing second stat
- `6026` `UnexpectedSecondStat` — Unexpected second stat
- `6027` `Overflow` — Overflow
- `6028` `TradeNotActive` — Trade not active
- `6029` `InvalidTrader` — Invalid trader
- `6030` `WinnerMismatch` — Winner mismatch
- `6031` `TradeTermsMismatch` — Trade terms mismatch
- `6032` `UnauthorizedSettler` — Unauthorized settler
- `6033` `FundsBelowMinimumDeposit` — Funds below minimal deposit amount
- `6034` `InsufficientUserBalance` — Insufficient token balance
- `6035` `ZeroAmount` — Cannot withdraw zero amount
- `6036` `VaultNotEmpty` — Vault not empty
- `6037` `InsufficientVaultBalance` — Insufficient vault balance
- `6038` `CalculationError` — Calculation error
- `6039` `InvalidSubscriptionTs` — Subscription end Ts invalid
- `6040` `CannotShortenSubscription` — Cannot shorten an existing subscription
- `6041` `InvalidWeeks` — Weeks must be a multiple of 4
- `6042` `InvalidTimeAlignment` — Invalid time alignment
- `6043` `InvalidEpochDayAlignment` — Invalid epoch day alignment
- `6044` `AccountDataTooSmall` — Account data too small
- `6045` `InsufficientLiquidity` — Insufficient liquidity
- `6046` `InvalidAmount` — Invalid amount
- `6047` `InvalidExpiration` — Invalid expiration
- `6048` `FixtureMismatch` — Fixture mismatch
- `6049` `PeriodMismatch` — Period mismatch
- `6050` `IntentNotActive` — Intent not active
- `6051` `OrderNotYetExpired` — Order not yet expired
- `6052` `TermsMismatch` — Terms mismatch
- `6053` `StatKeyMismatch` — Stat key mismatch
- `6054` `InvalidVault` — Invalid vault
- `6055` `EquivocationAttempt` — Equivocation attempt
- `6056` `NumericOverflow` — Numeric overflow
- `6057` `InvalidAccountData` — Invalid account data
- `6058` `RateLimitExceeded` — Rate limit exceeded
- `6059` `InvalidServiceLevelId` — Invalid service level Id
- `6060` `InitialRowsLimitExceeded` — Initial rows limit exceeded
- `6061` `MissingStat` — Missing stat
- `6062` `ProofTooLarge` — Proof too large
- `6063` `TradeTooSmall` — Trade too small
- `6064` `MaxRowsLimitExceeded` — Max rows limit exceeded
- `6065` `UnauthorizedAdmin` — Unauthorized admin
- `6066` `InvalidAccount` — invalid account
- `6067` `MissingSummary` — Missing summary
- `6068` `MissingProof` — Missing proof
- `6069` `TooManyStats` — Stat index exceeds maximum allowed limit
- `6070` `DuplicateStatCoverage` — Stat index is evaluated multiple times
- `6071` `IncompleteStatCoverage` — Not all extracted stats were evaluated
- `6072` `MissingDistancePredicate` — Distance predicate is missing for geometric targets
- `6073` `IndexOutOfBounds` — Index out of bounds
- `6074` `StatNotZero` — Stat not zero
- `6075` `LengthMismatch` — Length mismatch
- `6076` `InvalidMultiproof` — Invalid multiproof
- `6077` `MissingProofNode` — Missing proof node
- `6078` `InvalidProofPath` — Invalid proof path

## Types

- `BatchMetadata`
- `BinaryExpression`
- `Comparison`
- `Fixture`
- `FixtureBatchSummary`
- `FixtureUpdateStats`
- `GeometricTarget`
- `MarketIntentParams`
- `NDimensionalStrategy`
- `Odds`
- `OddsBatchSummary`
- `OddsUpdateStats`
- `PricingMatrix`
- `ProofNode`
- `ScoreStat`
- `ScoresBatchSummary`
- `ScoresUpdateStats`
- `ServiceRow`
- `StatLeaf`
- `StatPredicate`
- `StatTerm`
- `StatValidationInput`
- `StatValidationInputV3`
- `TraderPredicate`
