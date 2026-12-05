# Starfield Globals and Quests: data files

This folder holds the data behind [Starfield Globals and Quests](https://taosecurity.github.io/starfield-globals-quests/) as plain files that scripts and AI tools can read.

The page lists every global variable and every quest in Starfield and its official add-ons, with their IDs, starting values and quest stages. The files below hold the same lists.

The data was read from Starfield game version 1.16.244.0.

## Files

- `globals.json` and `globals.csv` hold every global variable the page lists (3,711 rows).
- `quests.json` and `quests.csv` hold every quest the page lists (2,727 rows).
- `quest-stages.json` and `quest-stages.csv` hold every quest stage the page lists (20,688 rows).

Each JSON file is one object with the keys `game_version`, `generated` (the date the files were made), `source` (the page address), `fields` (a one-sentence description of every field) and `rows` (the list of records). Each CSV file holds the same rows in UTF-8 with a header row.

Where a field is a list, the JSON file holds a real list. The CSV file joins the values with a semicolon and a space (`; `), and splitting the cell on that text recovers the list.

Yes-or-no fields appear as `true` or `false` in the JSON files and as the text `true` or `false` in the CSV files. A value that does not apply appears as an empty string (or an empty list) in the JSON files and as an empty cell in the CSV files.

Some text cells start with a plus sign, a minus sign, an equals sign or an at sign. Spreadsheet programs may read such cells as formulas, so import the CSV files with every column set to text, or use the JSON files instead. The data itself is not altered.

## Every global variable the page lists

Each row is one global variable.

| Field | Meaning |
| --- | --- |
| `editor_id` | The global's Editor ID. It is empty for the few globals that have none. |
| `form_id` | The FormID as a hex string, using the default load order (the same ID the page shows at first). |
| `value` | The starting value stored in the game files, as text. |
| `constant` | True when the game files mark the global constant, so scripts cannot change it. |
| `group` | The group the page puts the global in. |
| `note` | Our short explanation of what the global does. Notes come from the global's name, its value and the quests that use it, and were not tested in the game. Many globals have none. |
| `used_by_quests` | The Editor IDs of the quests whose conditions or scripts name the global. |
| `other_records` | How many other records, besides those quests, point at the global. |
| `add_on_change` | A note when an add-on plugin sets a different value for the global. It is empty otherwise. |
| `source` | Where the record comes from: the main game or the name of an add-on. |
| `plugin` | The plugin file that defines the record, in lower case. |
| `local_id` | The record's own number inside its plugin, as a hex string without the load order prefix. |

## Every quest the page lists

Each row is one quest.

| Field | Meaning |
| --- | --- |
| `title` | The quest's title as the game shows it. Many background quests have an internal description or no title. |
| `editor_id` | The quest's Editor ID. |
| `form_id` | The FormID as a hex string, using the default load order (the same ID the page shows at first). |
| `kind` | The kind of quest the game files give, such as Main Quest or Side Quest. |
| `faction` | The faction the quest belongs to, when the game files name one. |
| `group` | The group the page puts the quest in. |
| `stage_count` | How many stages the quest has. The quest-stages files list them. |
| `source` | Where the record comes from: the main game or the name of an add-on. |
| `plugin` | The plugin file that defines the record, in lower case. |
| `local_id` | The record's own number inside its plugin, as a hex string without the load order prefix. |

## Every quest stage the page lists

Each row is one stage of one quest. Join it to the quests file with the quest's Editor ID or FormID.

| Field | Meaning |
| --- | --- |
| `quest_editor_id` | The Editor ID of the quest the stage belongs to. |
| `quest_form_id` | The quest's FormID as a hex string, using the default load order. |
| `stage` | The stage number, which is the number you give to the setstage console command. |
| `runs_at_start` | True when the stage runs when the quest starts. |
| `runs_at_stop` | True when the stage runs when the quest stops. |
| `completes_quest` | True when the stage marks the quest completed. |
| `fails_quest` | True when the stage marks the quest failed. |
| `note` | What the developers noted for the stage. It is empty when they left no note. |

## Notes

Add-on FormIDs depend on load order. The FormID columns use the game's built-in default order. Your own load order may give an add-on record a different first two hex digits after `0x`, while the last six (`local_id`) stay the same. The page explains how to work out the prefix for your load order.

Base game IDs start with `0x00` and never depend on load order.

Only names, FormIDs, Editor IDs, values and developer notes are included. No game code or game files are in this folder.

## License

The data is released under the MIT License. The full text is in the LICENSE file at https://github.com/taosecurity/starfield-globals-quests/blob/main/LICENSE.
