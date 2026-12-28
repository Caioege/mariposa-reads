Set shell = CreateObject("WScript.Shell")
node = shell.ExpandEnvironmentStrings("%ProgramFiles%") & "\nodejs\node.exe"
command = Chr(34) & node & Chr(34) & " " & Chr(34) & "D:\src\mariposa\scripts\iniciar-windows.mjs" & Chr(34)
shell.Run command, 0, False
