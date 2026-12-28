# Marketer publishing channels and per-channel links

Date: 2026-12-27
Status: approved

## Intent

On انضم كمسوق, publishing places should match the channels marketers actually use, and each chosen place should collect its own link.

## Goals

- Channels: إنستغرام، تيك توك، فيسبوك، واتساب، تيليجرام، أخرى.
- Remove سناب شات and موقع أو مدونة from the apply form and from new applications.
- Choosing a channel moves it to the top and opens a link field under it, with a platform placeholder.
- Links stay optional.
- Admin shows each channel with its link.
- Old applications that stored snapchat, website, or a single profile link still display.

## Non-goals

- Making links required.
- Changing payout methods, login, or marketer rates.

## Approaches

1. Keep one shared link field. Rejected: the owner asked for a field per chosen channel.
2. Add a new database column for a links map. Rejected: `profile_link` already stores the apply link.
3. Store a JSON object of channel → link in `profile_link`, and keep reading a plain legacy URL. Chosen.

## Design

Apply form uses the same expandable rows as payout methods. Selected channels sort above unselected ones, in the order they were chosen.

Placeholders:

- instagram: `https://www.instagram.com/`
- tiktok: `https://www.tiktok.com/@`
- facebook: `https://www.facebook.com/people`
- whatsapp: `https://wa.me/`
- telegram: `https://t.me/`
- other: `https://`

`POST /marketers/apply` accepts `links` as a map. If `links` is empty, the old `link` string is still accepted so existing tests keep working.

Stored `profile_link` is either a legacy URL or JSON such as `{"facebook":"https://www.facebook.com/people"}`. Admin parses JSON when present; otherwise it shows the old single link.

New applies reject `snapchat` and `website`. Admin still labels those keys for old rows.
