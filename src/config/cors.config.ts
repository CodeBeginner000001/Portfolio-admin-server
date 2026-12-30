import { ConfigService } from '@nestjs/config';

export function getClientOrigins(configService: ConfigService) {
  return (configService.get<string>('app.clientUrl') ?? '') // extract the clientUrl from the configService, defaulting to an empty string if not found
    .split(', ') // split the clientUrl string into an array of origins using a comma as the delimiter
    .map((origin) => origin.trim()) // trim whitespace from each origin in the array
    .filter(Boolean); // filter out any empty strings from the array, leaving only valid origins
}

export function getCorsOptions(configService: ConfigService) {
  const clientOrigins = getClientOrigins(configService); // call the getClientOrigins function to retrieve the array of client origins from the configService

  return {
    methods: 'GET,POST,PUT,PATCH,DELETE', // specify the allowed HTTP methods for CORS requests
    // `*` cannot be used with credentials, so wildcard mode reflects the
    // caller's origin instead.
    origin: clientOrigins.includes('*') // check if the clientOrigins array includes a wildcard origin (`*`)
      ? true // if it does, allow all origins by returning `true`
      : clientOrigins.length === 1 // if there is only one origin in the clientOrigins array, return that single origin
        ? clientOrigins[0]
        : clientOrigins, // if there are multiple origins in the clientOrigins array, return the entire array of origins
    credentials: true, // allow credentials (cookies, authorization headers, etc.) to be included in CORS requests
    preflightContinue: false, // do not pass the CORS preflight response to the next handler, instead respond with a 204 status code
    optionsSuccessStatus: 204, // set the status code for successful OPTIONS requests to 204 (No Content)
  };
}
