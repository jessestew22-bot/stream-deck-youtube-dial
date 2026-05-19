import streamDeck from "@elgato/streamdeck";
import { YouTubeDialScrub } from "./actions/youtube-dial-scrub";
import { HelperClient } from "./helper-client";

const helper = new HelperClient();
helper.start();

streamDeck.actions.registerAction(new YouTubeDialScrub(helper));
void streamDeck.connect();
