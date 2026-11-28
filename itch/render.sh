#!/bin/sh
# Renders the itch.io images to PNG with headless Edge (or Chrome): sh itch/render.sh
# (the animated cover, embed background and wide cover come from node itch/cover-gif.mjs; the screenshots from
# node itch/screenshots.mjs, with the dev server running)
# --allow-file-access-from-files: the pages load art.js and ../src/*.js as modules from file://
cd "$(dirname "$0")"
BROWSER="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
[ -f "$BROWSER" ] || BROWSER="/c/Program Files/Google/Chrome/Application/chrome.exe"
DIR="$(pwd -W)"
URL="file:///$(echo "$DIR" | sed 's/ /%20/g')"

render() { # page width height scale output [more browser flags]
	rm -f "$5"
	"$BROWSER" --headless=new --disable-gpu --disable-lcd-text --hide-scrollbars --force-device-scale-factor="$4" \
		--allow-file-access-from-files --virtual-time-budget=3000 $6 \
		--window-size="$2,$3" --screenshot="$5" "$URL/$1" 2>/dev/null
	# Edge can return before its screenshot is written, and a render started before the last one is done
	# can be lost, so wait (up to 20s) for the file to be written in full
	LAST=-1
	for _ in $(seq 100); do
		SIZE=0
		[ -f "$5" ] && SIZE=$(wc -c < "$5")
		[ "$SIZE" -gt 0 ] && [ "$SIZE" = "$LAST" ] && return
		LAST=$SIZE
		sleep 0.2
	done
	echo "not rendered: $5"
}

# to check a layout or a moment by eye: sh itch/render.sh "cover.html#embed-preview" 640 360 1 preview.png
#                                       sh itch/render.sh "cover.html#cover@1.5" 630 500 1 moment.png
if [ $# -gt 0 ]; then
	render "$1" "$2" "$3" "$4" "$5" "$6"
	exit
fi

render "cover.html#cover" 630 500 1 "$DIR/cover.png"
render "cover.html#cover" 630 500 1 "$DIR/cover.png"
render "cover.html#cover" 630 500 2 "$DIR/cover-2x.png"
render "cover.html#embed" 640 360 1 "$DIR/embed-bg.png"
render "cover.html#social" 1200 630 1 "$DIR/social.png"
render "cover.html#wide" 840 360 1 "$DIR/wide-cover.png"
# the button and the title on transparency, for itch's logo (it replaces the page's title)
render logo.html 1000 300 1 "$DIR/logo.png" --default-background-color=00000000
# how to play, in a picture, for the page's text
render rules.html 450 460 2 "$DIR/rules.png"
# a seamless tile for the page's background (set the page's background color to its ground, GROUND in tile.html)
render tile.html 960 960 1 "$DIR/tile.png"
