# Discord Analog — Design System

## Overview
Pixel-accurate recreation of the Discord dark UI. The app is always rendered in dark mode. All measurements, colors, and behaviors mirror the live Discord web client (captured from `discord.com/channels/@me`).

## Tech Stack
- **Framework:** Vite + React + TypeScript
- **Styling:** Tailwind CSS v4
- **Components:** shadcn/ui v4 (Radix UI)
- **Icons:** Lucide React

## Layout

### Three-Column Structure
```
┌─────────┬─────────────────────────────┬───────────┐
│ Servers │ Channels / DMs              │ Members   │
│ rail    │ sidebar                     │ sidebar   │
│  72px   │ 240px                       │ 240px     │
├─────────┴─────────────────────────────┴───────────┤
│ Header (channel name + topic + tools)  48px        │
├───────────────────────────────────────────────────┤
│ Messages stream (scrollable)                       │
│                                                   │
├───────────────────────────────────────────────────┤
│ Message composer  44px input                       │
└───────────────────────────────────────────────────┘
```

### Structural Tokens
| Token | Value |
|---|---|
| Server rail width | `72px` |
| Channel sidebar width | `240px` |
| Members sidebar width | `240px` |
| Header height | `48px` |
| User panel height | `53px` |
| Composer min-height | `68px` |

## Color Palette

### Backgrounds
| Token | Hex | Usage |
|---|---|---|
| `--color-bg-primary` | `#313338` | Main chat background |
| `--color-bg-secondary` | `#2B2D31` | Channel/members sidebars |
| `--color-bg-secondary-alt` | `#232428` | Server rail, user panel |
| `--color-bg-tertiary` | `#1E1F22` | Title bar, search, inputs |
| `--color-bg-floating` | `#111214` | Popovers, modals, context menus |
| `--color-bg-modifier-hover` | `#35373C` | Row hover |
| `--color-bg-modifier-active` | `#3B3D44` | Active/selected row |

### Text
| Token | Hex | Usage |
|---|---|---|
| `--color-text-normal` | `#DBDEE1` | Primary text, messages |
| `--color-text-muted` | `#949BA4` | Metadata, placeholders |
| `--color-text-link` | `#00A8FC` | Links, mentions |

### Interactive
| Token | Hex | Usage |
|---|---|---|
| `--color-interactive-normal` | `#B5BAC1` | Default icons |
| `--color-interactive-hover` | `#DBDEE1` | Hovered icons |
| `--color-interactive-active` | `#FFFFFF` | Active icon |
| `--color-interactive-muted` | `#4E5058` | Disabled/dividers |

### Brand & Status
| Token | Hex | Usage |
|---|---|---|
| `--color-brand` | `#5865F2` | Primary buttons, unread dot |
| `--color-brand-hover` | `#4752C4` | Brand hover |
| `--color-status-online` | `#23A55A` | Online |
| `--color-status-idle` | `#F0B232` | Idle/Away |
| `--color-status-dnd` | `#F23F43` | Do Not Disturb |
| `--color-status-offline` | `#80848E` | Offline/Invisible |
| `--color-danger` | `#ED4245` | Destructive actions |

## Typography

- **Font:** `Geist Variable` (fallback: `Inter`, `gg sans`, system-ui)
- **Weights:** 400 (regular), 500 (medium), 600 (semibold), 700 (bold)
- **Line-height:** messages `1.375`, UI `1.2`

| Level | Size | Weight | Usage |
|---|---|---|---|
| Server/channel title | `16px` | `600` | Sidebar headers |
| Username | `14px` | `500` | Message author |
| Message body | `14px` | `400` | Chat content |
| Timestamp | `12px` | `400` | Message time |
| Role header | `12px` | `600` | Members sidebar |
| Small UI | `11px` | `500` | Badges, tooltips |

## Components

### Server Rail
- Circular server icons, `48px` diameter.
- Default border-radius: `50%`.
- Hover: `border-radius: 16px`, scale `1.05`.
- Selected: `border-radius: 16px`, white left pill indicator.
- Unread: white pill indicator on the left, smaller than selected.
- Home icon (Discord logo) at top.
- Separator: `2px` wide, `32px` long, `#35363A`.
- Add/Explore buttons at bottom.

### Channel Sidebar
- Header: server name + chevron, `48px` height.
- Category headers: `12px` uppercase, `#949BA4`, chevron rotate on collapse.
- Channel rows: `30px` height, `8px` horizontal padding, `6px` vertical gap.
- Selected channel: `#3B3D44` background, white text.
- Unread channel: white channel name.
- Muted channel: `#80848E` text.
- Voice channel shows connected users as avatars.
- User panel at bottom with mute/deafen/settings.

### Chat Header
- Left: channel icon + name + topic/description.
- Right: search, inbox, help, members toggle icons.
- Border-bottom: `1px solid #1F2023`.

### Message
- Avatar: `40px` circle, margin-right `16px`.
- Header: username + bot badge + timestamp.
- Body: `14px/1.375` text.
- Hover: action bar appears (reaction, reply, edit, more).
- Mention: orange background highlight, `@username` orange.
- New message divider: red line + "NEW" badge.

### Composer
- Rounded container `#383A40`, min-height `44px`.
- Placeholder `#949BA4`.
- Buttons: gift, GIF, sticker, emoji left; send right.

### Members Sidebar
- Role groups separated by `24px` role headers `#949BA4`.
- Member row: `42px` height, avatar `32px` + username.
- Status indicator: `10px` circle at bottom-right of avatar.
- Activity: secondary line `#949BA4`.

### Modals / Popovers
- Background: `#111214`.
- Border-radius: `4px`.
- Header: title + close X top-right.
- Backdrop: `#000000` 70% opacity.

## Spacing Scale
Base `4px`.
- `space-1`: `4px`
- `space-2`: `8px`
- `space-3`: `12px`
- `space-4`: `16px`
- `space-5`: `20px`
- `space-6`: `24px`

## Border Radius
- Buttons/inputs: `3px`
- Cards/modals: `4px`
- Avatars: `50%`
- Mention badge: `10px` (pill)
- Server hover/selected: `16px`

## Icons
All icons from `lucide-react`. Default icon color `#B5BAC1`, hover `#DBDEE1`, active `#FFFFFF`. Size `20px` for sidebar, `24px` for header actions.

## Accessibility
- Focus rings: `2px solid #5865F2` with `2px` offset.
- ARIA labels on icon-only buttons.
- Keyboard navigation for channel lists and modals.
- Respect `prefers-reduced-motion` for hover transitions.
