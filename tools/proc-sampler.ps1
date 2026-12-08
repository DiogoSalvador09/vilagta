# What a test browser costs the whole PC, about once a second: CPU (cores busy), RAM, GPU busy % and GPU memory,
# for every browser process started after -Since, plus the machine totals (so other programs' load shows too).
# One JSON line per sample into -Out. Stops when -Stop (a file) exists. Used by tools/load-impact.mjs.
param([string]$Out, [string]$Stop, [string]$Since, [string]$Names = 'chrome-headless-shell,chrome,headless_shell', [int]$LowPri = 0)
# -LowPri 1: every test-browser process drops to Idle CPU priority, so the PC's own programs (and Diogo's game) win
$t0 = [datetime]::Parse($Since)   # (PowerShell names are case-blind: $since would BE the [string] param)
$nameList = $Names.Split(',')
$prev = @{}; $prevT = Get-Date; $types = @{}
$cores = [Environment]::ProcessorCount
while (-not (Test-Path $Stop)) {
  $ps = Get-Process -Name $nameList -ErrorAction SilentlyContinue | Where-Object { $_.StartTime -ge $t0 }
  $ids = @{}; foreach ($p in $ps) { $ids[[string]$p.Id] = $p }
  $paths = @('\GPU Engine(*)\Utilization Percentage', '\GPU Process Memory(*)\Dedicated Usage', '\GPU Process Memory(*)\Shared Usage', '\Processor(_Total)\% Processor Time', '\GPU Adapter Memory(*)\Dedicated Usage')
  $c = $null
  try { $c = Get-Counter -Counter $paths -SampleInterval 1 -MaxSamples 1 -ErrorAction SilentlyContinue } catch {}
  $now = Get-Date; $dt = ($now - $prevT).TotalSeconds; $prevT = $now
  $cpu = 0.0; $ws = 0; $priv = 0; $per = @{}; $mem = @{}
  foreach ($k in $ids.Keys) {
    $p = $ids[$k]; $t = $p.TotalProcessorTime.TotalSeconds
    if (-not $types.ContainsKey($k) -and $LowPri) { try { $p.PriorityClass = 'Idle' } catch {} }
    if (-not $types.ContainsKey($k)) { $cl = (Get-CimInstance Win32_Process -Filter "ProcessId=$k" -ErrorAction SilentlyContinue).CommandLine; $types[$k] = if ($cl -match '--type=([a-z-]+)') { if ($cl -match 'utility-sub-type=([a-zA-Z.]+)') { 'util:' + ($Matches[1] -replace '.*\.', '') } else { $Matches[1] } } else { 'browser' } }
    if ($prev.ContainsKey($k)) { $d = ($t - $prev[$k]) / $dt; $cpu += $d; $ty = $types[$k]; if ($per.ContainsKey($ty)) { $per[$ty] += $d } else { $per[$ty] = $d } }
    $prev[$k] = $t; $ws += $p.WorkingSet64; $priv += $p.PrivateMemorySize64; $ty2 = $types[$k]; $mem[$ty2] = [math]::Round(($mem[$ty2] + $p.PrivateMemorySize64 / 1MB))
  }
  $g3d = 0.0; $gAll3d = 0.0; $gCopy = 0.0; $ded = 0; $shr = 0; $sysCpu = 0; $adDed = 0
  $byEng = @{}
  if ($c) {
    foreach ($s in $c.CounterSamples) {
      $inst = $s.InstanceName; $path = $s.Path
      if ($path -like '*gpu engine*') {
        if ($inst -match '^pid_(\d+)_.*engtype_(.+)$') {
          $pid_ = $Matches[1]; $eng = $Matches[2]
          if ($eng -eq '3d') { $gAll3d += $s.CookedValue }
          if ($ids.ContainsKey($pid_)) { if ($eng -eq '3d') { $g3d += $s.CookedValue } elseif ($eng -like 'copy*') { $gCopy += $s.CookedValue } }
        }
      } elseif ($path -like '*gpu process memory*dedicated*') {
        if ($inst -match '^pid_(\d+)_' -and $ids.ContainsKey($Matches[1])) { $ded += $s.CookedValue }
      } elseif ($path -like '*gpu process memory*shared*') {
        if ($inst -match '^pid_(\d+)_' -and $ids.ContainsKey($Matches[1])) { $shr += $s.CookedValue }
      } elseif ($path -like '*processor(_total)*') { $sysCpu = $s.CookedValue }
      elseif ($path -like '*gpu adapter memory*') { if ($s.CookedValue -gt $adDed) { $adDed = $s.CookedValue } }
    }
  }
  $o = [ordered]@{ t = [DateTimeOffset]::Now.ToUnixTimeMilliseconds(); n = $ids.Count;
    cpuCores = [math]::Round($cpu, 2); sysCpuPct = [math]::Round($sysCpu, 1); cores = $cores;
    wsMB = [math]::Round($ws / 1MB); privMB = [math]::Round($priv / 1MB);
    gpu3d = [math]::Round($g3d, 1); gpuCopy = [math]::Round($gCopy, 1); gpuAll3d = [math]::Round($gAll3d, 1);
    vramMB = [math]::Round($ded / 1MB); sharedMB = [math]::Round($shr / 1MB); adapterVramMB = [math]::Round($adDed / 1MB); per = $per; mem = $mem }
  foreach ($k in @($per.Keys)) { $per[$k] = [math]::Round($per[$k], 2) }
  ($o | ConvertTo-Json -Compress -Depth 3) | Add-Content -Path $Out -Encoding utf8
}
