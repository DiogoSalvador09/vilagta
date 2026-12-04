# Prints one line per headless/Chrome browser main process: "pid" (used by the perf probes to tell other sessions'
# browsers from their own).
Get-CimInstance Win32_Process | Where-Object { ($_.Name -like '*headless*' -or $_.Name -eq 'chrome.exe') -and $_.CommandLine -notmatch '--type=' } | ForEach-Object { $_.ProcessId }
