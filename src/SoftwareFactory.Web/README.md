# SoftwareFactory.Web

A small ASP.NET Core MVC application targeting .NET 8.

## Run locally

From this directory:

```bash
dotnet restore
dotnet run
```

Open the local URL printed by ASP.NET Core. The Home page is the default route; use the sidebar to open Calculator.

## Pages

- `/` — Home
- `/Home/Calculator` — Calculator

The calculator performs basic arithmetic in the browser. It does not send calculations to a server.
