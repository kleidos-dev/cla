# SPDX-FileCopyrightText: 2026 José M. Requena Plens
# SPDX-License-Identifier: MIT
r"""Runs a command that may hold at most a given number of file descriptors, with no shell between.

The limit is set soft and hard (``RLIMIT_NOFILE``), so Node, which raises its soft limit to the
hard one when it starts, cannot lift it; the command inherits it, its standard streams and its
environment, and none of the descriptors Python opened. The command and its arguments are passed
on as a list, never read by a shell. The run's exit code is the command's, or 128 plus the signal
that ended it, as a shell answers. Standard library only.

    python3 -I scripts/test/nofile.py 256 /usr/bin/node script.ts --test
"""

import resource
import subprocess
import sys

#: What a run that is not given a limit and a command ends with.
USAGE = 2


def main(argv: list[str]) -> int:
    if len(argv) < 3 or not argv[1].isdigit():
        print("usage: nofile.py LIMIT COMMAND [ARG...]", file=sys.stderr)
        return USAGE
    limit = int(argv[1])
    resource.setrlimit(resource.RLIMIT_NOFILE, (limit, limit))
    code = subprocess.run(argv[2:], check=False).returncode
    return code if code >= 0 else 128 - code


if __name__ == "__main__":
    sys.exit(main(sys.argv))
