import streamDeck from "@elgato/streamdeck";
import { YouTubeDialScrub } from "./actions/youtube-dial-scrub";
import { YouTubeDialSpeed } from "./actions/youtube-dial-speed";
import { HelperClient } from "./helper-client";

const helper = new HelperClient();
helper.start();

streamDeck.actions.registerAction(new YouTubeDialScrub(helper));
streamDeck.actions.registerAction(new YouTubeDialSpeed(helper));
void streamDeck.connect();
