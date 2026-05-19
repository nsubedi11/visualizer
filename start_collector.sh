#!/bin/bash
#SBATCH --account=alhalah-gpu-np
#SBATCH --partition=alhalah-gpu-np
#SBATCH --time=3-00:00:00
#SBATCH -o slurm-%j.out-%N # name of the stdout, using the job number (%j) and the first node (%N)
#SBATCH -e slurm-%j.err-%N # name of the stderr, using job and first node values
#SBATCH --nodes=1
#SBATCH --ntasks=1
#SBATCH --cpus-per-task=4
#SBATCH --mem=25G

curl ifconfig.me

DANGEROUSLY_DISABLE_HOST_CHECK=true npm run both &

while true; do
    sleep 5  # check every 5 seconds
    if curl -s --head http://localhost:3000 | head -n 1 | grep -q "200\|301\|302"; then
        echo "Server is running on port 3000"
        break
    else
        echo "Waiting for server to start on port 3000..."
    fi
done

npx localtunnel --port 3000
    