# Machine Setup Plan

> 20 nodes

## Key Concepts

- **setup.rs** (20 connections) — `xtask/src/setup.rs`
- **plan_actions()** (17 connections) — `xtask/src/setup.rs`
- **lapidary_settings()** (8 connections) — `xtask/src/setup.rs`
- **settings()** (7 connections) — `xtask/src/setup.rs`
- **a_fully_set_up_machine_only_reports()** (5 connections) — `xtask/src/setup.rs`
- **an_installed_but_disabled_plugin_is_enabled_rather_than_reinstalled()** (5 connections) — `xtask/src/setup.rs`
- **market()** (5 connections) — `xtask/src/setup.rs`
- **Value** (5 connections)
- **Marketplace** (4 connections) — `xtask/src/setup.rs`
- **Plugin** (4 connections) — `xtask/src/setup.rs`
- **a_marketplace_registered_from_a_different_repo_is_reported_and_left_alone()** (4 connections) — `xtask/src/setup.rs`
- **plugin()** (4 connections) — `xtask/src/setup.rs`
- **a_bare_machine_registers_and_installs_everything()** (3 connections) — `xtask/src/setup.rs`
- **a_non_github_marketplace_cannot_have_its_skills_materialized()** (3 connections) — `xtask/src/setup.rs`
- **a_plugin_naming_an_undeclared_unregistered_marketplace_is_reported_not_guessed()** (3 connections) — `xtask/src/setup.rs`
- **a_plugin_set_to_false_is_a_deliberate_opt_out_and_is_skipped()** (3 connections) — `xtask/src/setup.rs`
- **declared_marketplaces()** (3 connections) — `xtask/src/setup.rs`
- **declared_plugins()** (3 connections) — `xtask/src/setup.rs`
- **settings_with_neither_key_plans_nothing_rather_than_failing()** (3 connections) — `xtask/src/setup.rs`
- **the_additional_marketplaces_alias_is_read_too()** (3 connections) — `xtask/src/setup.rs`

## Relationships

- [Xtask Entry Point](Xtask_Entry_Point.md) (3 shared connections)
- [Setup Actions](Setup_Actions.md) (2 shared connections)
- [Parallel Lane Tooling](Parallel_Lane_Tooling.md) (1 shared connections)

## Source Files

- `xtask/src/setup.rs`

## Audit Trail

- EXTRACTED: 53 (90%)
- INFERRED: 6 (10%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*