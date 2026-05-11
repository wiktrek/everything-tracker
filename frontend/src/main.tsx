import { Route, Router } from "@solidjs/router";
import { QueryClient, QueryClientProvider } from "@tanstack/solid-query";
import { render } from "solid-js/web";
import App from "./App";
import HomeRoute from "./routes/index";
import ExportsRoute from "./routes/Exports";
import GraphsRoute from "./routes/Graphs";
import SettingsRoute from "./routes/Settings";
import TrackerNewRoute from "./routes/trackers/new";
import PublicProfileRoute from "./routes/@/[username]";
import "./styles.css";

const queryClient = new QueryClient();

render(
	() => (
		<QueryClientProvider client={queryClient}>
			<Router>
				<Route path="/" component={App}>
					<Route path="/" component={HomeRoute} />
					<Route path="/graphs" component={GraphsRoute} />
					<Route path="/exports" component={ExportsRoute} />
					<Route path="/settings" component={SettingsRoute} />
					<Route path="/trackers/new" component={TrackerNewRoute} />
					<Route path="/@/:username" component={PublicProfileRoute} />
				</Route>
			</Router>
		</QueryClientProvider>
	),
	document.getElementById("root")!,
);
